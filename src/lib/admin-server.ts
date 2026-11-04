import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { randomBytes, randomUUID } from "node:crypto";
import { isPasswordHash, passwordVersion, sessionIsActive, tokenHash, verifyPassword } from "./admin-security";
import { emptyProfile, invoiceTotal, isShareToken, parseInvoice, type Invoice, type InvoiceShare, type IssuerProfile, type SavedInvoice, type SavedProfile } from "./invoice";

export class AdminError extends Error {
  constructor(message: string, public status = 503) { super(message); }
}

export const sessionCookie = process.env.NODE_ENV === "production" ? "__Host-eln_admin" : "eln_admin";

export function adminConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const hash = process.env.ADMIN_PASSWORD_HASH || "";
  const origin = process.env.ADMIN_ORIGIN || "";
  try {
    const site = new URL(origin);
    const database = new URL(url || "");
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(site.hostname);
    if (!key || !isPasswordHash(hash) || site.origin !== origin || site.username || site.password
      || !["http:", "https:"].includes(site.protocol) || (!local && site.protocol !== "https:")
      || !["http:", "https:"].includes(database.protocol)) throw new Error();
  } catch {
    throw new AdminError("Admin belum siap digunakan. Hubungi pemilik situs.");
  }
  return { url: url!, key: key!, hash, origin, version: passwordVersion(hash) };
}

function database() {
  const config = adminConfig();
  return createClient(config.url, config.key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (url, options) => fetch(url, { ...options, cache: "no-store" }) } });
}

function storageError(operation: string, error: { code?: string } | null, status: number): never {
  const code = error?.code;
  console.error("[admin-storage]", JSON.stringify({
    operation,
    status: Number.isInteger(status) && status >= 0 && status <= 599 ? status : 0,
    code: typeof code === "string" && /^(?:[A-Z0-9]{5}|PGRST[0-9]{3})$/.test(code) ? code : "UNKNOWN",
  }));
  throw new AdminError("Penyimpanan admin tidak tersedia. Coba lagi setelah konfigurasi diperiksa.");
}

export async function hasAdminSession(touch = false): Promise<boolean> {
  const config = adminConfig();
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
    console.warn("[admin-session]", JSON.stringify({ reason: token ? "cookie-invalid" : "cookie-missing", secure: process.env.NODE_ENV === "production" }));
    return false;
  }
  const db = database();
  const digest = tokenHash(token);
  const { data, error, status } = await db.from("eln_admin_sessions").select("created_at,last_seen_at,expires_at,password_version").eq("token_hash", digest).maybeSingle();
  if (error) storageError("session-read", error, status);
  if (!data) {
    console.warn("[admin-session]", JSON.stringify({ reason: "session-missing" }));
    return false;
  }
  const now = Date.now();
  const session = { createdAt: Date.parse(data.created_at), lastSeenAt: Date.parse(data.last_seen_at), expiresAt: Date.parse(data.expires_at), passwordVersion: data.password_version };
  if (!sessionIsActive(session, config.version, now)) {
    console.warn("[admin-session]", JSON.stringify({
      reason: "session-inactive",
      versionMatches: session.passwordVersion === config.version,
      ageSeconds: Math.floor((now - session.createdAt) / 1000),
      idleSeconds: Math.floor((now - session.lastSeenAt) / 1000),
      expiresInSeconds: Math.floor((session.expiresAt - now) / 1000),
    }));
    return false;
  }
  if (!touch) return true;
  const result = await db.from("eln_admin_sessions").update({ last_seen_at: new Date(now).toISOString() })
    .eq("token_hash", digest).eq("password_version", config.version)
    .gt("expires_at", new Date(now).toISOString())
    .gt("created_at", new Date(now - 8 * 60 * 60 * 1000).toISOString())
    .gt("last_seen_at", new Date(now - 30 * 60 * 1000).toISOString()).select("token_hash").maybeSingle();
  if (result.error) storageError("session-touch", result.error, result.status);
  return !!result.data;
}

export async function requireAdmin() {
  if (!await hasAdminSession(true)) throw new AdminError("Sesi berakhir. Masukkan password kembali sebelum menyimpan.", 401);
}

export async function loginAdmin(password: string) {
  const config = adminConfig();
  const db = database();
  const attempt = await db.rpc("eln_admin_allow_login");
  if (attempt.error) storageError("login-limit", attempt.error, attempt.status);
  if (attempt.data !== true) throw new AdminError("Terlalu banyak percobaan. Coba kembali dalam 15 menit.", 429);
  if (!await verifyPassword(password, config.hash)) throw new AdminError("Password tidak sesuai.", 401);
  const token = randomBytes(32).toString("base64url");
  const { data, error, status } = await db.from("eln_admin_sessions").insert({ token_hash: tokenHash(token), password_version: config.version }).select("expires_at").single();
  if (error || !data) storageError("session-create", error, status);
  // Replace this browser's previous session when logging in again.
  const jar = await cookies();
  const previous = jar.get(sessionCookie)?.value;
  if (previous && /^[A-Za-z0-9_-]{43}$/.test(previous)) {
    const removed = await db.from("eln_admin_sessions").delete().eq("token_hash", tokenHash(previous));
    if (removed.error) storageError("session-replace", removed.error, removed.status);
  }
  jar.set(sessionCookie, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", expires: new Date(data.expires_at), priority: "high" });
}

export async function logoutAdmin() {
  const jar = await cookies();
  const token = jar.get(sessionCookie)?.value;
  if (token && /^[A-Za-z0-9_-]{43}$/.test(token)) {
    const { error, status } = await database().from("eln_admin_sessions").delete().eq("token_hash", tokenHash(token));
    if (error) storageError("session-revoke", error, status);
  }
  jar.set(sessionCookie, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", expires: new Date(0), maxAge: 0 });
}

export async function loadAdminData(): Promise<{ invoices: SavedInvoice[]; profile: SavedProfile; shares: InvoiceShare[] }> {
  const db = database();
  const [invoices, profile] = await Promise.all([
    db.from("eln_invoices").select("id,number,data,revision,updated_at").order("updated_at", { ascending: false }).limit(200),
    db.from("eln_invoice_profile").select("data,revision").eq("singleton", true).maybeSingle(),
  ]);
  if (invoices.error) storageError("invoice-list", invoices.error, invoices.status);
  if (profile.error) storageError("profile-read", profile.error, profile.status);
  const shares: InvoiceShare[] = [];
  for (let offset = 0; ; offset += 1000) {
    const result = await db.from("eln_invoice_shares").select("token,invoice_id,invoice_revision,number:snapshot->>number,created_at")
      .is("revoked_at", null).order("token").range(offset, offset + 999);
    if (result.error?.code === "PGRST205" || result.error?.code === "42P01") break;
    if (result.error) storageError("share-list", result.error, result.status);
    shares.push(...(result.data || []).map(row => shareMetadata(row)));
    if (!result.data || result.data.length < 1000) break;
  }
  return {
    invoices: (invoices.data || []).map(row => ({ ...row.data, id: row.id, number: row.number, revision: row.revision, updatedAt: row.updated_at } as SavedInvoice)),
    profile: profile.data ? { data: profile.data.data as IssuerProfile, revision: profile.data.revision } : { data: emptyProfile, revision: "" },
    shares,
  };
}

export async function saveInvoice(invoice: Invoice): Promise<SavedInvoice> {
  const db = database();
  const { id, revision, ...data } = invoice;
  const row = { number: data.number, data, total: invoiceTotal(data.lines), revision: randomUUID(), updated_at: new Date().toISOString() };
  const query = id ? db.from("eln_invoices").update(row).eq("id", id).eq("revision", revision!) : db.from("eln_invoices").insert(row);
  const result = await query.select("id,revision,updated_at").maybeSingle();
  if (result.error?.code === "23505") throw new AdminError("Nomor invoice sudah digunakan. Gunakan nomor lain.", 409);
  if (result.error) storageError("invoice-save", result.error, result.status);
  if (!result.data) throw new AdminError("Invoice berubah di tab lain. Salin isi yang belum tersimpan sebelum memuat ulang.", 409);
  return { ...data, id: result.data.id, revision: result.data.revision, updatedAt: result.data.updated_at };
}

export async function saveProfile(data: IssuerProfile, revision: string): Promise<SavedProfile> {
  const db = database();
  const row = { singleton: true, data, revision: randomUUID() };
  const query = revision ? db.from("eln_invoice_profile").update(row).eq("singleton", true).eq("revision", revision) : db.from("eln_invoice_profile").insert(row);
  const result = await query.select("revision").maybeSingle();
  if (result.error?.code === "23505" || (!result.error && !result.data)) throw new AdminError("Pengaturan berubah di tab lain. Muat ulang setelah menyalin perubahanmu.", 409);
  if (result.error || !result.data) storageError("profile-save", result.error, result.status);
  return { data, revision: result.data.revision };
}

function shareMetadata(row: { token: string; invoice_id: string; invoice_revision: string; number?: string; snapshot?: unknown; created_at: string }): InvoiceShare {
  return { token: row.token, invoiceId: row.invoice_id, invoiceRevision: row.invoice_revision,
    number: row.number || (row.snapshot ? parseInvoice(row.snapshot).number : ""), createdAt: row.created_at,
    url: `${adminConfig().origin}/invoice/${row.token}` };
}

export async function createInvoiceShare(id: string, revision: string): Promise<InvoiceShare> {
  const db = database();
  const source = await db.from("eln_invoices").select("data,number").eq("id", id).eq("revision", revision).maybeSingle();
  if (source.error) storageError("share-source", source.error, source.status);
  if (!source.data) throw new AdminError("Invoice berubah atau tidak ditemukan. Muat ulang sebelum membagikan.", 409);
  const existing = await db.from("eln_invoice_shares").select("token,invoice_id,invoice_revision,created_at")
    .eq("invoice_id", id).eq("invoice_revision", revision).is("revoked_at", null).maybeSingle();
  if (existing.error) storageError("share-read", existing.error, existing.status);
  if (existing.data) return shareMetadata({ ...existing.data, number: source.data.number });
  const snapshot = parseInvoice({ ...source.data.data, number: source.data.number });
  delete snapshot.id; delete snapshot.revision;
  const result = await db.from("eln_invoice_shares").insert({ token: randomBytes(32).toString("base64url"), invoice_id: id, invoice_revision: revision, snapshot })
    .select("token,invoice_id,invoice_revision,created_at").single();
  if (result.error?.code === "23505") {
    const concurrent = await db.from("eln_invoice_shares").select("token,invoice_id,invoice_revision,created_at")
      .eq("invoice_id", id).eq("invoice_revision", revision).is("revoked_at", null).maybeSingle();
    if (concurrent.error || !concurrent.data) storageError("share-create", concurrent.error, concurrent.status);
    return shareMetadata({ ...concurrent.data, number: snapshot.number });
  }
  if (result.error || !result.data) storageError("share-create", result.error, result.status);
  return shareMetadata({ ...result.data, number: snapshot.number });
}

export async function revokeInvoiceShare(token: string): Promise<void> {
  const result = await database().from("eln_invoice_shares").update({ revoked_at: new Date().toISOString() }).eq("token", token).is("revoked_at", null);
  if (result.error) storageError("share-revoke", result.error, result.status);
}

export async function loadSharedInvoice(token: string): Promise<{ invoice: Invoice; createdAt: string; url: string } | null> {
  if (!isShareToken(token)) return null;
  const result = await database().from("eln_invoice_shares").select("snapshot,created_at").eq("token", token).is("revoked_at", null).maybeSingle();
  if (result.error) storageError("share-public-read", result.error, result.status);
  if (!result.data) return null;
  return { invoice: parseInvoice(result.data.snapshot), createdAt: result.data.created_at, url: `${adminConfig().origin}/invoice/${token}` };
}
