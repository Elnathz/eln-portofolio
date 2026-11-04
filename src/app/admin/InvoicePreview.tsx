import { displayDate, invoiceTotal, lineAmount, rupiah, type Invoice } from "@/lib/invoice";
import styles from "./admin.module.css";

export default function InvoicePreview({ invoice, shareUrl }: { invoice: Invoice; shareUrl?: string }) {
  let total: number | null = null;
  try { total = invoiceTotal(invoice.lines); } catch { /* Invalid draft amounts remain visible for correction. */ }
  return (
    <article className={styles.paper} aria-label="Pratinjau invoice">
      <header className={styles.paperHeader}>
        <p className={styles.issuerName}><span aria-hidden="true">+</span>{invoice.issuer.name || "Nama penerbit belum diisi"}</p>
        <div className={styles.billTo}>
          <h2>Invoice</h2>
          <p>{invoice.number || "Nomor belum diisi"}</p>
          <p>Tanggal: {displayDate(invoice.issuedOn)}</p>
          <p className={`${styles.invoiceStatus} ${invoice.status === "paid" ? styles.paid : ""}`}>
            {invoice.status === "paid" ? "PAID / LUNAS" : invoice.status === "draft" ? "DRAF" : "BELUM LUNAS"}
          </p>
          <div className={styles.recipient}>
            <h3>Ditagihkan kepada</h3>
            <p>{invoice.clientName || "Klien belum diisi"}</p>
            {invoice.clientContact && <p className={styles.multiline}>{invoice.clientContact}</p>}
          </div>
        </div>
      </header>
      <table className={styles.invoiceTable}>
        <caption className={styles.srOnly}>Rincian tagihan</caption>
        <thead><tr><th scope="col">Deskripsi</th><th scope="col">Jumlah</th><th scope="col">Harga / Nilai kontrak</th><th scope="col">Nominal</th></tr></thead>
        <tbody>{invoice.lines.map((line, index) => {
          let amount: number | null = null;
          try { amount = lineAmount(line); } catch { /* An unfinished draft must not show a misleading total. */ }
          return <tr key={index}>
            <td className={styles.multiline}>{line.description || "Deskripsi belum diisi"}</td>
            <td data-label="Jumlah">{Number.isFinite(line.quantity) ? line.mode === "fixed" ? "1" : `${line.quantity}${line.mode === "percent" ? "%" : ""}` : "-"}</td>
            <td data-label="Harga / Nilai kontrak">{Number.isFinite(line.unitPrice) ? rupiah(line.unitPrice) : "-"}</td>
            <td data-label="Nominal">{amount === null ? "-" : rupiah(amount)}</td>
          </tr>;
        })}</tbody>
      </table>
      <div className={styles.paperSummary}>
        <div>
          {invoice.status === "paid" ? <>
            <p>Status pembayaran: LUNAS</p>
            <p>Tanggal pembayaran: {displayDate(invoice.paidOn)}</p>
            <p>Metode: {invoice.paymentMethod || "Belum diisi"}</p>
          </> : invoice.dueOn && <p>Jatuh tempo: {displayDate(invoice.dueOn)}</p>}
        </div>
        <dl className={styles.total}><div><dt>Subtotal</dt><dd>{total === null ? "-" : rupiah(total)}</dd></div><div><dt>Total</dt><dd>{total === null ? "-" : rupiah(total)}</dd></div></dl>
      </div>
      {invoice.notes && <div className={styles.paperNotes}><h3>Catatan</h3><p className={styles.multiline}>{invoice.notes}</p></div>}
      <footer className={styles.paperFooter}>
        <div><h3>Kontak</h3>{[invoice.issuer.contact, invoice.issuer.website, invoice.issuer.address].filter(Boolean).map((line, index) => <p key={index} className={styles.multiline}>{line}</p>)}</div>
        <div><h3>Informasi pembayaran</h3>
          {invoice.issuer.bankName && <p>Bank: {invoice.issuer.bankName}</p>}
          {invoice.issuer.bankHolder && <p>A/N: {invoice.issuer.bankHolder}</p>}
          {invoice.issuer.bankAccount && <p>No. rekening: {invoice.issuer.bankAccount}</p>}
        </div>
        {shareUrl && <div className={styles.paperShareLink}><h3>Versi invoice online</h3><a href={shareUrl} referrerPolicy="no-referrer">{shareUrl}</a></div>}
      </footer>
    </article>
  );
}
