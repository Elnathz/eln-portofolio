import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadSharedInvoice } from "@/lib/admin-server";
import InvoicePreview from "@/app/admin/InvoicePreview";
import styles from "@/app/admin/admin.module.css";
import PrintButton from "./PrintButton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Invoice | Eln", robots: { index: false, follow: false, nocache: true } };

export default async function SharedInvoicePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const shared = await loadSharedInvoice(token);
  if (!shared) notFound();
  const publishedOn = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" }).format(new Date(shared.createdAt));
  return <main className={`${styles.admin} ${styles.sharedPage}`} lang="id" data-invoice-workspace="true">
    <header className={styles.sharedToolbar}>
      <div><h1>Invoice {shared.invoice.number}</h1><p className={styles.muted}>Versi tetap, dibagikan {publishedOn}.</p></div>
      <PrintButton />
    </header>
    <div className={styles.workspace}><div className={styles.editor}><div className={styles.preview}>
      <InvoicePreview invoice={shared.invoice} shareUrl={shared.url} />
    </div></div></div>
  </main>;
}
