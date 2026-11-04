import { NextRequest, NextResponse } from "next/server";
import { AdminError, adminConfig, createInvoiceShare, loadAdminData, loginAdmin, logoutAdmin, requireAdmin, revokeInvoiceShare, saveInvoice, saveProfile } from "@/lib/admin-server";
import { isSameOrigin } from "@/lib/admin-security";
import { isShareToken, isUuid, parseInvoice, parseProfile } from "@/lib/invoice";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const responseHeaders = { "Cache-Control": "private, no-store, max-age=0", "Vary": "Cookie", "X-Content-Type-Options": "nosniff" };
const json = (value: unknown, status = 200) => NextResponse.json(value, { status, headers: responseHeaders });

function failure(error: unknown) {
  return error instanceof AdminError ? json({ error: error.message }, error.status) : json({ error: "Permintaan gagal. Status penyimpanan belum dapat dipastikan; coba kembali." }, 503);
}

async function readBody(request: NextRequest): Promise<Record<string, unknown>> {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") throw new AdminError("Gunakan format JSON.", 415);
  const reader = request.body?.getReader();
  if (!reader) throw new AdminError("Data permintaan kosong.", 400);
  let size = 0;
  const chunks: Uint8Array[] = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 64 * 1024) { await reader.cancel(); throw new AdminError("Data terlalu besar. Maksimal 64 KB.", 413); }
      chunks.push(value);
    }
    const body = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
    return body;
  } catch (error) {
    if (error instanceof AdminError) throw error;
    throw new AdminError("Format data permintaan tidak valid.", 400);
  } finally { reader.releaseLock(); }
}

export async function GET() {
  try { await requireAdmin(); return json(await loadAdminData()); }
  catch (error) { return failure(error); }
}

export async function POST(request: NextRequest) {
  try {
    const config = adminConfig();
    if (!isSameOrigin(request.headers.get("origin"), config.origin) || request.headers.get("sec-fetch-site") === "cross-site") throw new AdminError("Asal permintaan tidak diizinkan.", 403);
    const body = await readBody(request);
    if (body.action === "login") {
      if (typeof body.password !== "string" || !body.password || body.password.length > 256) throw new AdminError("Password tidak valid.", 400);
      await loginAdmin(body.password);
      return json({ ok: true });
    }
    if (body.action === "logout") { await logoutAdmin(); return json({ ok: true }); }
    await requireAdmin();
    if (body.action === "touch") return json({ ok: true });
    if (body.action === "share-invoice") {
      if (!isUuid(body.id) || !isUuid(body.revision)) throw new AdminError("Identitas atau versi invoice tidak valid.", 400);
      return json({ share: await createInvoiceShare(body.id, body.revision) });
    }
    if (body.action === "revoke-share") {
      if (!isShareToken(body.token)) throw new AdminError("Link invoice tidak valid.", 400);
      await revokeInvoiceShare(body.token);
      return json({ ok: true });
    }
    if (body.action === "save-invoice") {
      let invoice;
      try { invoice = parseInvoice(body.invoice); }
      catch (error) { throw new AdminError(error instanceof Error ? error.message : "Invoice tidak valid.", 400); }
      return json({ invoice: await saveInvoice(invoice) });
    }
    if (body.action === "save-profile") {
      if (body.revision !== "" && !isUuid(body.revision)) throw new AdminError("Versi pengaturan tidak valid.", 400);
      let profile;
      try { profile = parseProfile(body.profile); }
      catch (error) { throw new AdminError(error instanceof Error ? error.message : "Pengaturan tidak valid.", 400); }
      return json({ profile: await saveProfile(profile, body.revision as string) });
    }
    throw new AdminError("Tindakan tidak dikenal.", 400);
  } catch (error) { return failure(error); }
}
