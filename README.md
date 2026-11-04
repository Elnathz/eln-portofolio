This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Admin invoice

Dashboard tersedia di `/admin`, tanpa tautan pada halaman portofolio. Admin memakai
satu password, tanpa email atau pendaftaran. Invoice tersimpan di Supabase dan
diekspor melalui **Cetak / Simpan PDF** pada browser.

### Konfigurasi lokal

1. Salin `.env.example` menjadi `.env.local`. Jika file tujuan sudah ada, tambahkan
   hanya variabel yang belum tersedia. Jangan menimpa konfigurasi yang sudah ada.
   File `.env.local` tidak masuk Git.
2. Pada Supabase Dashboard, buka **Project Settings > Data API**. Isi Project URL
   pada `NEXT_PUBLIC_SUPABASE_URL`.
3. Buka **Project Settings > API Keys**. Isi server secret key pada
   `SUPABASE_SECRET_KEY`. Jika memakai legacy `service_role`, isi
   `SUPABASE_SERVICE_ROLE_KEY` sebagai gantinya. Cukup salah satu. Jangan memakai
   publishable/anon key untuk server admin. Jangan tambahkan awalan `NEXT_PUBLIC_`
   pada key server.
4. Buka **SQL Editor** dan jalankan seluruh isi
   `supabase/migrations/202611030001_admin_invoices.sql` pada project tersebut.
   SQL membuat empat tabel privat dan pembatas percobaan login. SQL tidak mengisi
   data invoice atau rekening dan tidak menghapus tabel yang sudah ada.
5. Jalankan `node scripts/set-admin-password.mjs` langsung di terminal. Gunakan
   Node.js 22.18 atau lebih baru. Ketik password minimal 8 karakter, lalu
   konfirmasi. Input disembunyikan; perintah menyimpan hash ke `.env.local` dan
   mempertahankan variabel lain. Jangan mengirim password, hash, atau key lewat chat.
6. Pastikan `ADMIN_ORIGIN=http://localhost:3001`, tanpa garis miring di akhir.
   Jalankan `npm run dev`, lalu buka `http://localhost:3001/admin`.

Mengaktifkan project Supabase saja belum membuat tabel atau konfigurasi aplikasi.
Admin menolak akses apabila konfigurasi belum lengkap atau database tidak tersedia.

### Penggunaan

- Isi **Pengaturan** untuk menyimpan identitas penerbit, kontak, dan rekening.
- Pilih **Buat invoice**. Isi nomor unik, klien, tanggal, dan pekerjaan. Perhitungan
  mendukung persentase termin, jumlah dikali harga satuan, atau nominal langsung.
  Nilai menggunakan rupiah bulat; jumlah/persentase maksimal dua angka desimal.
  Maksimal 30 item dan total Rp1 triliun per invoice.
- Pilih **Draf**, **Belum lunas**, atau **Lunas**. Status lunas memerlukan tanggal
  dan metode pembayaran. Lunas berlaku untuk tagihan tersebut, bukan otomatis
  seluruh nilai kontrak.
- Simpan sebelum mencetak. Pada dialog cetak, pilih A4, skala 100%, dan nonaktifkan
  header/footer browser untuk hasil dokumen bersih. Isi panjang mengalir ke halaman
  berikutnya. Ketepatan pemisahan halaman perlu diperiksa pada preview cetak browser.
- Duplikasi membuat draf baru, mengosongkan nomor dan catatan pembayaran. Perubahan
  pengaturan penerbit tidak mengubah snapshot penerbit pada invoice lama.
- Jika session berakhir ketika mengedit, masukkan password kembali tanpa menutup
  halaman. Input tetap di memori halaman. Tidak ada penyimpanan data privat di
  `localStorage`; menutup tab tetap dapat kehilangan perubahan yang belum disimpan.
- Pembaruan memakai pemeriksaan revisi. Jika tab lain mengubah dokumen yang sama,
  penyimpanan ditolak agar perubahan tidak tertimpa. Salin input sebelum memuat ulang.
- Daftar memuat maksimal 200 invoice terbaru. Tidak ada fitur penghapusan invoice.

### Bagikan invoice sebagai link tetap

Terapkan `supabase/migrations/202611040001_invoice_shares.sql` setelah migration
admin sebelumnya. SQL membuat tabel snapshot privat, satu link aktif per revisi,
dan izin server yang hanya dapat menyisipkan snapshot atau mencabut aksesnya.
Kolom isi snapshot tidak dapat diperbarui melalui server key. Jika tabel belum
dibuat, daftar dan editor invoice tetap bisa dibuka; pembuatan link belum tersedia.

Untuk CLI Supabase 3 yang sudah login, periksa target project sebelum menjalankan:

```powershell
npx supabase db query --remote --file supabase/migrations/202611040001_invoice_shares.sql
```

Perintah tersebut menjalankan SQL langsung. Ia tidak memperbarui riwayat migration
`db push`. Jika menggunakan alur migration CLI, pastikan migration awal sudah
tercatat sebelum menjalankan `db push`; jangan menandai migration yang belum
diterapkan sebagai selesai. Jangan menjalankan ulang file berbagi yang sudah
berhasil diterapkan karena tabelnya sudah ada.

1. Simpan invoice, lalu pilih **Bagikan versi ini**. Server menyalin isi dari
   revisi yang tersimpan, bukan dari formulir yang belum disimpan.
2. Pada **Link versi tetap**, pilih **Salin link** atau **Buka / Cetak versi ini**.
   Jika clipboard tidak tersedia, pilih alamat link untuk menyalinnya manual.
3. **Cetak / Simpan PDF** dari versi tersebut mencantumkan link yang sama.
   Editor juga mencantumkannya ketika revisi invoice masih cocok dan tidak berubah.
4. Setelah mengedit dan menyimpan invoice, buat link untuk revisi barunya.
   Link sebelumnya tetap menampilkan isi lama sampai dicabut, termasuk status
   pembayaran yang berlaku saat versi itu dibuat.
5. **Cabut akses** menghentikan pembukaan link tersebut. Tindakan ini tidak
   menghapus invoice asli, link revisi lain, atau PDF yang sudah diunduh penerima.

Bagian **Link aktif** di daftar invoice memuat seluruh link yang belum dicabut,
termasuk milik invoice di luar 200 terbaru. Kontrol pencabutan tidak bergantung
pada batas daftar invoice.

Penerima tidak perlu login. Siapa pun yang memegang link dapat membaca isi,
kontak, dan rekening pada versi tersebut. URL memakai token acak 256 bit;
tabel tetap privat tanpa policy publik. Jangan mencatat atau memublikasikan
token/link invoice klien. Halaman memakai no-store, noindex dan no-referrer,
tetapi penerima tetap bisa menyimpan atau meneruskan isinya.

Link dibentuk dari `ADMIN_ORIGIN`. Gunakan origin HTTPS website yang sudah online
untuk berbagi ke klien. Link `localhost` hanya tersedia di komputer lokal.

### Session dan keamanan

Token session acak hanya dikirim melalui cookie `HttpOnly`, `SameSite=Strict`,
`Path=/`, serta `Secure` dan awalan `__Host-` pada produksi. Database hanya menyimpan
hash token. Session berakhir tepat setelah 30 menit tanpa aktivitas atau 8 jam
sejak login. Aktivitas klik/keyboard memperbarui session paling sering sekali
per menit. Membiarkan halaman terbuka tidak memperpanjang session.

Semua perubahan database berlangsung di server setelah pemeriksaan session.
Pembacaan publik hanya mengembalikan snapshot milik token link yang masih aktif.
Permintaan perubahan wajib berasal dari `ADMIN_ORIGIN`, dengan JSON maksimal
64 KB. Tabel admin mengaktifkan RLS dan tidak memberikan akses kepada role anon
atau authenticated. Jangan menambahkan policy publik untuk tabel-tabel tersebut.
Server secret/service-role key memiliki akses tinggi, sehingga tidak boleh dipakai
di komponen client atau dikirim ke browser.

Pembatas login tersimpan atomik di Supabase: maksimal lima percobaan dalam
15 menit untuk satu admin, dibagi seluruh instance aplikasi. Pembatas global ini
juga dapat menunda login pemilik jika pihak lain menghabiskan jatah percobaan.
Logout mencabut session di database. Mengganti hash password membatalkan semua
session lama setelah konfigurasi baru aktif. Baris session kedaluwarsa tidak
memberikan akses meskipun belum dibersihkan dari database.

### Produksi Vercel

Isi variabel yang sama melalui **Project Settings > Environment Variables**.
Gunakan `ADMIN_ORIGIN` berupa origin HTTPS domain produksi yang benar, tanpa garis
miring di akhir. Nilai lokal bukan konfigurasi produksi. Lakukan redeploy setelah
mengubah environment variables; aplikasi memakai nilai dari deployment aktif.

Untuk mengambil hash dari `.env.local` ke pengaturan Vercel, lakukan secara privat
di komputermu. Jangan memasukkannya ke source code, commit, pesan chat, atau log.
Preview deployment perlu origin tersendiri dan sebaiknya memakai database terpisah.

### Verifikasi

```bash
node --test tests/admin.test.mjs
npm run lint
npm run build
node --test tests/admin-http.test.mjs
```

Tes Node memeriksa password, kompatibilitas hash dengan pembacaan environment
Next.js, batas session, origin, validasi input, dan perhitungan nominal. Pengujian
HTTP menjalankan build produksi dengan konfigurasi sementara dan respons database
yang disimulasikan pada batas fetch server. Tes ini tidak memakai key atau data
Supabase nyata.
Pemeriksaan mencakup akses tanpa session, CSRF, batas payload, cookie logout,
cache privat, isolasi halaman admin, penolakan akses ketika database gagal,
publikasi revisi tersimpan, snapshot setelah edit, escaping HTML, tautan cetak,
serta pencabutan link tanpa membatalkan link revisi lain.
Pengujian login, penyimpanan, pembatasan lintas instance, dan kebijakan RLS terhadap database
nyata baru dapat dijalankan setelah konfigurasi serta migrasi di atas selesai.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
