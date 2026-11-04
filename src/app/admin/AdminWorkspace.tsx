"use client";

import { useEffect, useRef, useState, type ComponentProps, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { flushSync } from "react-dom";
import { ArrowLeft, Copy, Eye, EyeOff, FilePlus2, LogOut, Plus, Printer, Save, Share2, Trash2 } from "lucide-react";
import { emptyProfile, invoiceTotal, parseInvoice, parseProfile, rupiah, displayDate, type Invoice, type InvoiceLine, type InvoiceShare, type IssuerProfile, type SavedInvoice, type SavedProfile } from "@/lib/invoice";
import InvoicePreview from "./InvoicePreview";
import styles from "./admin.module.css";

class RequestError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

async function requestAdmin(body: Record<string, unknown>) {
  let response: Response;
  try { response = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store" }); }
  catch { throw new RequestError("Koneksi terputus. Status penyimpanan belum dapat dipastikan; periksa kembali sebelum mengulang.", 0); }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new RequestError(result.error || "Permintaan gagal. Status penyimpanan belum dapat dipastikan.", response.status);
  return result;
}

function Field({ label, ...input }: ComponentProps<"input"> & { label: string }) {
  return <label className={styles.field}><span>{label}</span><input {...input} /></label>;
}

function TextArea({ label, ...input }: ComponentProps<"textarea"> & { label: string }) {
  return <label className={styles.field}><span>{label}</span><textarea rows={3} {...input} /></label>;
}

export function LoginForm({ onSuccess }: { onSuccess?: () => void }) {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const password = new FormData(form).get("password");
    setBusy(true); setError("");
    try {
      await requestAdmin({ action: "login", password });
      form.reset();
      if (onSuccess) onSuccess(); else router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Login gagal."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={login} className={styles.stack} aria-busy={busy}>
    <label className={styles.field}><span>Password admin</span>
      <span className={styles.passwordInput}>
        <input name="password" type={visible ? "text" : "password"} autoComplete="current-password" required maxLength={256} aria-describedby={error ? "login-error" : "login-help"} />
        <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Sembunyikan password" : "Tampilkan password"} aria-pressed={visible}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
      </span>
    </label>
    <p id="login-help" className={styles.muted}>Session berakhir setelah 30 menit tidak aktif, maksimal 8 jam.</p>
    {error && <p id="login-error" role="alert" className={styles.error}>{error}</p>}
    <button className={styles.primary} type="submit" disabled={busy}>{busy ? "Memeriksa..." : "Masuk"}</button>
  </form>;
}

function ShareLinks({ shares, currentRevision, busy, expired, onCopy, onRevoke }: {
  shares: InvoiceShare[]; currentRevision?: string; busy: boolean; expired: boolean;
  onCopy: (url: string) => void; onRevoke: (share: InvoiceShare) => void;
}) {
  return <div className={styles.sharePanel}>{shares.map(share => <div className={styles.shareRow} key={share.token}>
    <div><strong>{currentRevision ? share.invoiceRevision === currentRevision ? "Versi saat ini" : "Versi sebelumnya" : share.number}</strong><p className={styles.muted}>{currentRevision && `${share.number} · `}{new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(share.createdAt))}</p></div>
    <Field label="Link invoice" value={share.url} readOnly onFocus={event => event.currentTarget.select()} />
    <div className={styles.shareActions}><a className={styles.secondary} href={share.url} target="_blank" rel="noopener noreferrer">Buka / Cetak versi ini</a><button className={styles.secondary} type="button" onClick={() => onCopy(share.url)} disabled={busy}><Copy size={16} aria-hidden="true" />Salin link</button><button className={styles.back} type="button" onClick={() => onRevoke(share)} disabled={busy || expired}>Cabut akses</button></div>
  </div>)}</div>;
}

function ProfileFields({ value, onChange }: { value: IssuerProfile; onChange: (value: IssuerProfile) => void }) {
  const change = (key: keyof IssuerProfile, text: string) => onChange({ ...value, [key]: text });
  return <div className={styles.stack}>
    <Field label="Nama penerbit" value={value.name} onChange={e => change("name", e.target.value)} required maxLength={160} autoComplete="name" />
    <Field label="Kontak" value={value.contact} onChange={e => change("contact", e.target.value)} maxLength={300} />
    <Field label="Website" value={value.website} onChange={e => change("website", e.target.value)} maxLength={200} />
    <TextArea label="Alamat" value={value.address} onChange={e => change("address", e.target.value)} maxLength={500} />
    <div className={styles.twoColumns}>
      <Field label="Nama bank" value={value.bankName} onChange={e => change("bankName", e.target.value)} maxLength={120} />
      <Field label="Nomor rekening" value={value.bankAccount} onChange={e => change("bankAccount", e.target.value)} maxLength={80} inputMode="numeric" />
    </div>
    <Field label="Atas nama rekening" value={value.bankHolder} onChange={e => change("bankHolder", e.target.value)} maxLength={160} />
  </div>;
}

function newInvoice(issuer: IssuerProfile): Invoice {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return { number: "", issuedOn: today, dueOn: "", clientName: "", clientContact: "", status: "draft", paidOn: "", paymentMethod: "", notes: "", issuer: { ...issuer }, lines: [{ description: "", mode: "percent", quantity: 30, unitPrice: 0 }] };
}

const statusLabels = { draft: "Draf", unpaid: "Belum lunas", paid: "Lunas" };

export default function AdminWorkspace({ initialInvoices, initialProfile, initialShares }: { initialInvoices: SavedInvoice[]; initialProfile: SavedProfile; initialShares: InvoiceShare[] }) {
  const [invoices, setInvoices] = useState(initialInvoices);
  const [shares, setShares] = useState(initialShares);
  const [profile, setProfile] = useState(initialProfile);
  const [profileDraft, setProfileDraft] = useState(initialProfile.data || emptyProfile);
  const [view, setView] = useState<"invoices" | "settings">("invoices");
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [mobilePreview, setMobilePreview] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [profileDirty, setProfileDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [expired, setExpired] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const lastActivity = useRef(0);
  const allowUnload = useRef(false);
  const hasChanges = dirty || profileDirty;

  useEffect(() => {
    if (!hasChanges) return;
    const prevent = (event: BeforeUnloadEvent) => { if (!allowUnload.current) { event.preventDefault(); event.returnValue = ""; } };
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, [hasChanges]);

  useEffect(() => {
    const activity = () => {
      if (document.visibilityState !== "visible" || Date.now() - lastActivity.current < 60_000) return;
      lastActivity.current = Date.now();
      requestAdmin({ action: "touch" }).catch(caught => { if (caught instanceof RequestError && caught.status === 401) setExpired(true); });
    };
    window.addEventListener("pointerdown", activity);
    window.addEventListener("keydown", activity);
    return () => { window.removeEventListener("pointerdown", activity); window.removeEventListener("keydown", activity); };
  }, []);

  function showError(caught: unknown) {
    if (caught instanceof RequestError && caught.status === 401) setExpired(true);
    setError(caught instanceof Error ? caught.message : "Perubahan belum tersimpan. Coba kembali.");
  }
  function navigate(next: "invoices" | "settings", selected: Invoice | null = null) {
    if (busy) return;
    if (hasChanges && !window.confirm("Ada perubahan yang belum disimpan. Tinggalkan formulir ini?")) return;
    setView(next); setInvoice(selected); setDirty(!!selected && !selected.id); setProfileDirty(false); setProfileDraft(profile.data); setError(""); setNotice(""); setMobilePreview(false);
  }
  function change(value: Partial<Invoice>) { if (invoice) { setInvoice({ ...invoice, ...value }); setDirty(true); setNotice(""); } }
  function lineChange(index: number, values: Partial<InvoiceLine>) {
    if (invoice) change({ lines: invoice.lines.map((line, i) => i === index ? { ...line, ...values } : line) });
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!invoice) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const parsed = parseInvoice(invoice);
      const result = await requestAdmin({ action: "save-invoice", invoice: parsed });
      const saved = result.invoice as SavedInvoice;
      setInvoice(saved); setInvoices(previous => [saved, ...previous.filter(row => row.id !== saved.id)].slice(0, 200)); setDirty(false); setNotice("Invoice tersimpan.");
    } catch (caught) { showError(caught); }
    finally { setBusy(false); }
  }
  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const parsed = parseProfile(profileDraft);
      const result = await requestAdmin({ action: "save-profile", profile: parsed, revision: profile.revision });
      setProfile(result.profile); setProfileDraft(result.profile.data); setProfileDirty(false); setNotice("Pengaturan tersimpan untuk invoice baru.");
    } catch (caught) { showError(caught); }
    finally { setBusy(false); }
  }
  async function publish() {
    if (!invoice?.id || !invoice.revision || dirty || busy || expired) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await requestAdmin({ action: "share-invoice", id: invoice.id, revision: invoice.revision });
      const share = result.share as InvoiceShare;
      setShares(previous => [share, ...previous.filter(row => row.token !== share.token)]);
      setNotice("Versi tetap siap dibagikan. Link juga dicantumkan saat versi ini dicetak.");
    } catch (caught) { showError(caught); }
    finally { setBusy(false); }
  }
  async function copyLink(url: string) {
    try { await navigator.clipboard.writeText(url); setError(""); setNotice("Link tersalin."); }
    catch { setError("Link belum tersalin. Pilih alamat link lalu salin secara manual."); }
  }
  async function revoke(share: InvoiceShare) {
    if (busy || !window.confirm("Cabut akses link versi ini? Penerima tidak dapat membukanya lagi. PDF yang sudah diunduh tetap tersimpan.")) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await requestAdmin({ action: "revoke-share", token: share.token });
      setShares(previous => previous.filter(row => row.token !== share.token)); setNotice("Akses link dicabut.");
    } catch (caught) { showError(caught); }
    finally { setBusy(false); }
  }
  async function logout() {
    if (hasChanges && !window.confirm("Keluar akan membuang perubahan yang belum disimpan. Tetap keluar?")) return;
    setBusy(true); setError("");
    try { await requestAdmin({ action: "logout" }); allowUnload.current = true; setDirty(false); setProfileDirty(false); window.location.assign("/admin"); }
    catch (caught) { showError(caught); setBusy(false); }
  }
  function duplicate(selected: Invoice) {
    const copy = structuredClone(selected);
    delete copy.id; delete copy.revision;
    copy.number = ""; copy.status = "draft"; copy.paidOn = ""; copy.paymentMethod = "";
    navigate("invoices", copy);
  }
  const filtered = invoices.filter(row => (filter === "all" || row.status === filter) && `${row.number} ${row.clientName}`.toLocaleLowerCase("id").includes(search.toLocaleLowerCase("id")));
  const invoiceShares = invoice?.id ? shares.filter(row => row.invoiceId === invoice.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : [];
  const currentShare = invoiceShares.find(row => row.invoiceRevision === invoice?.revision);

  return <main className={styles.admin} lang="id" data-invoice-workspace="true">
    <header className={styles.topbar}>
      <span className={styles.wordmark}>Eln / Invoice</span>
      <nav aria-label="Navigasi admin"><button type="button" disabled={busy} onClick={() => navigate("invoices")} aria-current={view === "invoices" ? "page" : undefined}>Invoice</button><button type="button" disabled={busy} onClick={() => navigate("settings")} aria-current={view === "settings" ? "page" : undefined}>Pengaturan</button></nav>
      <button type="button" className={styles.secondary} onClick={logout} disabled={busy}><LogOut size={16} aria-hidden="true" />Keluar</button>
    </header>
    <div className={styles.workspace}>
      {expired && <div className={styles.reauth}><h2>Masukkan password kembali</h2><p>Perubahan di formulir tetap tersedia selama halaman ini tidak ditutup.</p><LoginForm onSuccess={() => { setExpired(false); setError(""); lastActivity.current = Date.now(); }} /></div>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {notice && <p role="status" className={styles.success}>{notice}</p>}
      {view === "settings" ? <div className={styles.settings}>
        <div><h1>Pengaturan penerbit</h1><p className={styles.muted}>Kontak dan rekening untuk invoice baru. Invoice tersimpan mempertahankan data penerbitnya.</p></div>
        <form onSubmit={saveSettings} className={`${styles.panel} ${styles.stack}`} aria-busy={busy}>
          <fieldset disabled={busy}><legend className={styles.srOnly}>Data penerbit invoice</legend><ProfileFields value={profileDraft} onChange={value => { setProfileDraft(value); setProfileDirty(true); setNotice(""); }} /></fieldset>
          <button type="submit" className={styles.primary} disabled={busy || !profileDirty || expired}><Save size={16} aria-hidden="true" />{busy ? "Menyimpan..." : "Simpan pengaturan"}</button>
        </form>
      </div> : !invoice ? <>
        <div className={styles.titleRow}><div><h1>Invoice</h1><p className={styles.muted}>Tagihan dan catatan pembayaranmu, di satu tempat.</p></div><button className={styles.primary} type="button" onClick={() => navigate("invoices", newInvoice(profile.data))}><FilePlus2 size={18} aria-hidden="true" />Buat invoice</button></div>
        {!!shares.length && <details className={styles.panel}><summary>Link aktif ({shares.length})</summary><div className={styles.detailsContent}><p className={styles.muted}>Semua link yang masih dapat dibuka, termasuk invoice di luar daftar terbaru.</p><ShareLinks shares={shares} busy={busy} expired={expired} onCopy={copyLink} onRevoke={revoke} /></div></details>}
        <div className={styles.listToolbar}>
          <Field label="Cari nomor atau klien" type="search" value={search} onChange={event => setSearch(event.target.value)} />
          <label className={styles.field}><span>Status pembayaran</span><select value={filter} onChange={event => setFilter(event.target.value)}><option value="all">Semua status</option><option value="draft">Draf</option><option value="unpaid">Belum lunas</option><option value="paid">Lunas</option></select></label>
        </div>
        <p className={styles.muted}>{filtered.length} invoice ditampilkan{invoices.length === 200 ? " dari maksimal 200 invoice terbaru" : ""}.</p>
        {filtered.length ? <div className={styles.invoiceList}>{filtered.map(row => <div className={styles.invoiceRow} key={row.id}>
          <button type="button" onClick={() => navigate("invoices", structuredClone(row))} className={styles.rowIdentity}><strong>{row.number}</strong><span>{row.clientName} · {displayDate(row.issuedOn)}</span></button>
          <span className={`${styles.status} ${row.status === "paid" ? styles.paid : ""}`}>{statusLabels[row.status]}</span>
          <span className={styles.money}>{rupiah(invoiceTotal(row.lines))}</span>
          <button type="button" className={styles.iconButton} onClick={() => duplicate(row)} aria-label={`Duplikasi ${row.number}`}><Copy size={18} /></button>
        </div>)}</div> : <div className={styles.empty}><h2>{invoices.length ? "Tidak ada invoice yang cocok" : "Belum ada invoice"}</h2><p>{invoices.length ? "Ubah pencarian atau status pembayaran." : "Isi data penerbit di Pengaturan, lalu buat tagihan pertamamu."}</p></div>}
      </> : <>
        <div className={styles.titleRow}><div><button type="button" className={styles.back} disabled={busy} onClick={() => navigate("invoices")}><ArrowLeft size={16} aria-hidden="true" />Daftar invoice</button><h1>{invoice.id ? invoice.number : "Invoice baru"}</h1></div>
          <div className={styles.actions}><button className={styles.secondary} type="button" onClick={() => duplicate(invoice)} disabled={busy}><Copy size={16} aria-hidden="true" />Duplikasi</button><button className={styles.secondary} type="button" onClick={publish} disabled={!invoice.id || dirty || busy || expired || !!currentShare}><Share2 size={16} aria-hidden="true" />{currentShare ? "Versi ini dibagikan" : "Bagikan versi ini"}</button><button className={styles.secondary} type="button" onClick={() => window.print()} disabled={!invoice.id || dirty || busy || expired}><Printer size={16} aria-hidden="true" />Cetak / Simpan PDF</button><button form="invoice-editor" type="submit" className={styles.primary} onClick={() => flushSync(() => setMobilePreview(false))} disabled={busy || expired}><Save size={16} aria-hidden="true" />{busy ? "Memproses..." : "Simpan invoice"}</button></div>
        </div>
        <p className={styles.muted}>{dirty || !invoice.id ? "Simpan invoice sebelum mencetak. Perubahan belum tersimpan." : "Semua perubahan tersimpan."}</p>
        {!!invoiceShares.length && <section className={`${styles.panel} ${styles.sharePanel}`} aria-labelledby="invoice-sharing-title" aria-busy={busy}>
          <div><h2 id="invoice-sharing-title">Link versi tetap</h2><p className={styles.muted}>Siapa pun yang memiliki link dapat membaca versi tersebut. Edit invoice tidak mengubah link yang sudah dibagikan.</p></div>
          <ShareLinks shares={invoiceShares} currentRevision={invoice.revision} busy={busy} expired={expired} onCopy={copyLink} onRevoke={revoke} />
        </section>}
        <div className={styles.mobileTabs} role="group" aria-label="Tampilan editor"><button type="button" onClick={() => setMobilePreview(false)} aria-pressed={!mobilePreview}>Formulir</button><button type="button" onClick={() => setMobilePreview(true)} aria-pressed={mobilePreview}>Pratinjau</button></div>
        <div className={`${styles.editor} ${mobilePreview ? styles.showPreview : ""}`}>
          <form id="invoice-editor" onSubmit={save} className={styles.editorForm} aria-busy={busy}>
            <fieldset disabled={busy} className={styles.stack}>
              <legend className={styles.srOnly}>Isi invoice</legend>
              <div className={`${styles.panel} ${styles.stack}`}><h2>Identitas invoice</h2>
                <Field label="Nomor invoice" value={invoice.number} onChange={e => change({ number: e.target.value })} required maxLength={80} />
                <div className={styles.twoColumns}><Field label="Tanggal invoice" type="date" value={invoice.issuedOn} onChange={e => change({ issuedOn: e.target.value })} required min="2000-01-01" max="2099-12-31" /><Field label="Jatuh tempo (opsional)" type="date" value={invoice.dueOn} onChange={e => change({ dueOn: e.target.value })} min={invoice.issuedOn} max="2099-12-31" /></div>
                <Field label="Nama klien" value={invoice.clientName} onChange={e => change({ clientName: e.target.value })} required maxLength={160} />
                <TextArea label="Kontak dan alamat klien (opsional)" value={invoice.clientContact} onChange={e => change({ clientContact: e.target.value })} maxLength={1000} />
              </div>
              <div className={`${styles.panel} ${styles.stack}`}><h2>Rincian tagihan</h2><p className={styles.muted}>Nominal rupiah dibulatkan per item, lalu dijumlahkan.</p>
                {invoice.lines.map((line, index) => <div className={styles.lineEditor} key={index}>
                  <div className={styles.lineTitle}><h3>Item {index + 1}</h3><button className={styles.iconButton} type="button" disabled={invoice.lines.length === 1} onClick={() => change({ lines: invoice.lines.filter((_, i) => i !== index) })} aria-label={`Hapus item ${index + 1}`}><Trash2 size={16} /></button></div>
                  <TextArea label="Deskripsi pekerjaan" value={line.description} onChange={e => lineChange(index, { description: e.target.value })} required maxLength={1000} rows={2} />
                  <label className={styles.field}><span>Perhitungan</span><select value={line.mode} onChange={e => { const mode = e.target.value as InvoiceLine["mode"]; lineChange(index, { mode, quantity: mode === "fixed" ? 1 : mode === "percent" ? 30 : 1 }); }}><option value="percent">Persentase termin</option><option value="quantity">Jumlah × harga satuan</option><option value="fixed">Nominal langsung</option></select></label>
                  <div className={styles.twoColumns}>{line.mode !== "fixed" && <Field label={line.mode === "percent" ? "Persentase (%)" : "Jumlah"} type="number" min="0.01" max={line.mode === "percent" ? 100 : 1000000} step="0.01" value={Number.isFinite(line.quantity) ? line.quantity : ""} onChange={e => lineChange(index, { quantity: e.target.valueAsNumber })} required />}
                    <Field label={line.mode === "percent" ? "Nilai kontrak (Rp)" : line.mode === "fixed" ? "Nominal (Rp)" : "Harga satuan (Rp)"} type="number" min="0" max="1000000000000" step="1" value={Number.isFinite(line.unitPrice) ? line.unitPrice : ""} onChange={e => lineChange(index, { unitPrice: e.target.valueAsNumber })} required />
                  </div>
                </div>)}
                <button type="button" className={styles.secondary} disabled={invoice.lines.length >= 30} onClick={() => change({ lines: [...invoice.lines, { description: "", mode: "fixed", quantity: 1, unitPrice: 0 }] })}><Plus size={16} aria-hidden="true" />Tambah item</button>
              </div>
              <div className={`${styles.panel} ${styles.stack}`}><h2>Pembayaran</h2>
                <label className={styles.field}><span>Status</span><select value={invoice.status} onChange={e => change({ status: e.target.value as Invoice["status"] })}><option value="draft">Draf</option><option value="unpaid">Belum lunas</option><option value="paid">Lunas</option></select></label>
                {invoice.status === "paid" && <><Field label="Tanggal pembayaran" type="date" value={invoice.paidOn} onChange={e => change({ paidOn: e.target.value })} required min="2000-01-01" max="2099-12-31" /><Field label="Metode pembayaran" value={invoice.paymentMethod} onChange={e => change({ paymentMethod: e.target.value })} required maxLength={160} /></>}
                <TextArea label="Catatan (opsional)" value={invoice.notes} onChange={e => change({ notes: e.target.value })} maxLength={2000} />
              </div>
              <details className={styles.panel}><summary>Data penerbit dan rekening invoice ini</summary><div className={styles.detailsContent}><ProfileFields value={invoice.issuer} onChange={issuer => change({ issuer })} /></div></details>
            </fieldset>
          </form>
          <div className={styles.preview}><div className={styles.previewLabel}><span>Pratinjau dokumen</span><span>A4</span></div><InvoicePreview invoice={invoice} shareUrl={!dirty ? currentShare?.url : undefined} /></div>
        </div>
      </>}
    </div>
  </main>;
}
