import type { Metadata } from "next";
import { AdminError, hasAdminSession, loadAdminData } from "@/lib/admin-server";
import AdminWorkspace, { LoginForm } from "./AdminWorkspace";
import styles from "./admin.module.css";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata: Metadata = {
  title: "Invoice | Eln",
  robots: { index: false, follow: false, nocache: true },
};

export default async function AdminPage() {
  let data: Awaited<ReturnType<typeof loadAdminData>> | null = null;
  let error = "";
  try {
    if (await hasAdminSession()) data = await loadAdminData();
  } catch (caught) {
    error = caught instanceof AdminError ? caught.message : "Admin sementara tidak tersedia. Coba kembali nanti.";
  }
  if (data) return <AdminWorkspace initialInvoices={data.invoices} initialProfile={data.profile} initialShares={data.shares} />;
  return (
    <main className={`${styles.admin} ${styles.loginPage}`} lang="id">
      <div className={styles.loginIntro}>
        <p className={styles.wordmark}>Eln / Invoice</p>
        <h1>Ruang kerja invoice.</h1>
        <p>Susun tagihan, catat pembayaran, simpan dokumennya.</p>
      </div>
      <div className={styles.loginPanel}>
        <h2>Akses admin</h2>
        {error ? <p role="alert" className={styles.error}>{error}</p> : <LoginForm />}
      </div>
    </main>
  );
}
