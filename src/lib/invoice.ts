export type IssuerProfile = {
  name: string;
  contact: string;
  website: string;
  address: string;
  bankName: string;
  bankAccount: string;
  bankHolder: string;
};

export type InvoiceLine = {
  description: string;
  mode: "percent" | "quantity" | "fixed";
  quantity: number;
  unitPrice: number;
};

export type Invoice = {
  id?: string;
  revision?: string;
  number: string;
  issuedOn: string;
  dueOn: string;
  clientName: string;
  clientContact: string;
  status: "draft" | "unpaid" | "paid";
  paidOn: string;
  paymentMethod: string;
  notes: string;
  issuer: IssuerProfile;
  lines: InvoiceLine[];
};

export type SavedInvoice = Invoice & { id: string; revision: string; updatedAt: string };
export type SavedProfile = { data: IssuerProfile; revision: string };
export type InvoiceShare = { token: string; invoiceId: string; invoiceRevision: string; number: string; createdAt: string; url: string };
export const isShareToken = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
export const emptyProfile: IssuerProfile = { name: "Farros Rifantiarno Ramadhani", contact: "", website: "", address: "", bankName: "", bankAccount: "", bankHolder: "" };
export const MAX_MONEY = 1_000_000_000_000;
export const isUuid = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Format data tidak valid.");
  return value as Record<string, unknown>;
}

function text(value: unknown, label: string, max: number, required = false): string {
  if (typeof value !== "string" || value.length > max || (required && !value.trim()) || value.includes("\0")) {
    throw new Error(`${label} tidak valid${required ? " atau belum diisi" : ""}.`);
  }
  return value.trim();
}

function date(value: unknown, label: string, required = false): string {
  const result = text(value, label, 10, required);
  if (!result && !required) return "";
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(result) || new Date(`${result}T00:00:00Z`).toJSON()?.slice(0, 10) !== result) {
    throw new Error(`${label} harus berupa tanggal yang valid.`);
  }
  return result;
}

export function parseProfile(value: unknown): IssuerProfile {
  const data = object(value);
  return {
    name: text(data.name, "Nama penerbit", 160, true),
    contact: text(data.contact, "Kontak", 300),
    website: text(data.website, "Website", 200),
    address: text(data.address, "Alamat", 500),
    bankName: text(data.bankName, "Nama bank", 120),
    bankAccount: text(data.bankAccount, "Nomor rekening", 80),
    bankHolder: text(data.bankHolder, "Nama pemilik rekening", 160),
  };
}

export function lineAmount(line: InvoiceLine): number {
  if (!Number.isSafeInteger(line.unitPrice) || line.unitPrice < 0 || line.unitPrice > MAX_MONEY
    || !Number.isFinite(line.quantity) || line.quantity <= 0 || line.quantity > 1_000_000
    || Math.abs(line.quantity * 100 - Math.round(line.quantity * 100)) > 0.000001
    || !["percent", "quantity", "fixed"].includes(line.mode)
    || (line.mode === "percent" && line.quantity > 100)
    || (line.mode === "fixed" && line.quantity !== 1)) throw new Error("Nilai, jumlah, atau persentase item tidak valid.");
  const divisor = BigInt(line.mode === "percent" ? 10_000 : 100);
  const amount = (BigInt(line.unitPrice) * BigInt(Math.round(line.quantity * 100)) + divisor / BigInt(2)) / divisor;
  if (amount > BigInt(MAX_MONEY)) throw new Error("Nilai item melebihi batas Rp1 triliun.");
  return Number(amount);
}

export function invoiceTotal(lines: InvoiceLine[]): number {
  const total = lines.reduce((sum, line) => sum + lineAmount(line), 0);
  if (!Number.isSafeInteger(total) || total > MAX_MONEY) throw new Error("Total invoice melebihi batas Rp1 triliun.");
  return total;
}

export function parseInvoice(value: unknown): Invoice {
  const data = object(value);
  if (data.id !== undefined && (!isUuid(data.id) || !isUuid(data.revision))) throw new Error("Identitas atau versi invoice tidak valid.");
  if (!["draft", "unpaid", "paid"].includes(data.status as string)) throw new Error("Status invoice tidak valid.");
  if (!Array.isArray(data.lines) || !data.lines.length || data.lines.length > 30) throw new Error("Invoice harus berisi 1 sampai 30 item.");
  const lines: InvoiceLine[] = data.lines.map((value: unknown) => {
    const row = object(value);
    const line = { description: text(row.description, "Deskripsi item", 1000, true), mode: row.mode as InvoiceLine["mode"], quantity: row.quantity as number, unitPrice: row.unitPrice as number };
    lineAmount(line);
    return line;
  });
  invoiceTotal(lines);
  const issuedOn = date(data.issuedOn, "Tanggal invoice", true);
  const dueOn = date(data.dueOn, "Jatuh tempo");
  if (dueOn && dueOn < issuedOn) throw new Error("Jatuh tempo tidak boleh sebelum tanggal invoice.");
  const paidOn = date(data.paidOn, "Tanggal pembayaran", data.status === "paid");
  const paymentMethod = text(data.paymentMethod, "Metode pembayaran", 160, data.status === "paid");
  return {
    ...(data.id ? { id: data.id as string, revision: data.revision as string } : {}),
    number: text(data.number, "Nomor invoice", 80, true), issuedOn, dueOn,
    clientName: text(data.clientName, "Nama klien", 160, true), clientContact: text(data.clientContact, "Kontak klien", 1000),
    status: data.status as Invoice["status"], paidOn: data.status === "paid" ? paidOn : "", paymentMethod: data.status === "paid" ? paymentMethod : "",
    notes: text(data.notes, "Catatan", 2000), issuer: parseProfile(data.issuer), lines,
  };
}

export const rupiah = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
export function displayDate(value: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))
    ? new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`)) : "-";
}
