"use client";

import { Printer } from "lucide-react";
import styles from "@/app/admin/admin.module.css";

export default function PrintButton() {
  return <button className={styles.primary} type="button" onClick={() => window.print()}><Printer size={16} aria-hidden="true" />Cetak / Simpan PDF</button>;
}
