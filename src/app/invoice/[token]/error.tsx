"use client";

import styles from "@/app/admin/admin.module.css";

export default function InvoiceError({ reset }: { reset: () => void }) {
  return <main className={`${styles.admin} ${styles.sharedPage}`} lang="id"><div className={styles.sharedToolbar}>
    <div><h1>Invoice sementara tidak tersedia</h1><p>Pemuatan gagal. Coba kembali beberapa saat lagi.</p></div>
    <button type="button" className={styles.primary} onClick={reset}>Coba kembali</button>
  </div></main>;
}
