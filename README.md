# SIMOBILE

Aplikasi kasir dan pengelolaan stok untuk Toko Makmur Jaya, dibangun menggunakan Ionic Angular (NgModules), PHP REST API, MySQL, IndexedDB (Dexie), dan Leaflet.

**Kelompok:** Warnet  
**Keperluan:** Project UAS Hybrid Mobile Programming (lanjutan dari project UTS)

## Anggota Kelompok

| No | Nama | NRP |
|----|------|-----|
| 1 | Michael Jaya | 160424096 |
| 2 | Richard Gerard Soentanto | 160424099 |
| 3 | Geraldine Steny Lae | 160424108 |
| 4 | Dennis Alexander Kamaruddin | 160424050 |

## Setup Backend (PHP & MySQL)

Kode backend berada di folder `simobile_api` (berisi `database.sql` dan 10 file `.php`).

1. Buka phpMyAdmin pada server database, lalu import file `simobile_api/database.sql`. File tersebut akan membuat 4 tabel (`branches`, `products`, `transactions`, `transaction_items`) beserta data awal cabang, produk, dan contoh transaksi.
2. Konfigurasikan kredensial database pada file `simobile_api/koneksi.php` (`$servername`, `$username`, `$password`, dan `$dbname`) sesuai akun database server yang dipakai.
3. Upload semua file `.php` dan folder `images/` ke direktori backend server. Pastikan folder `images/` memiliki izin tulis (`chmod 777` di Linux) agar upload foto dari kamera bisa tersimpan.
4. Sesuaikan URL endpoint API pada `src/environments/environment.ts` (development) dan `src/environments/environment.prod.ts` (production) agar mengarah ke folder backend di server:
   ```ts
   apiUrl: 'https://ubaya.fun/hybrid/160424096/warnet_simobile'
   ```

### Daftar Endpoint API

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/products.php` | Mengambil daftar produk (mendukung query `?search=` dan `?category=`) |
| GET | `/product_detail.php?id={id}` | Mengambil detail 1 produk berdasarkan ID |
| POST | `/new_product.php` | Menambahkan produk baru ke tabel `products` |
| POST | `/update_product.php` | Memperbarui data produk berdasarkan `id` |
| POST | `/delete_product.php` | Menghapus produk berdasarkan `id` |
| POST | `/upload_image.php` | Menerima gambar Base64 dari kamera/galeri dan menyimpannya ke `images/` |
| GET | `/transactions.php` | Mengambil riwayat transaksi dalam format Nested JSON |
| POST | `/new_transaction.php` | Menyimpan transaksi checkout ke database dan mengurangi stok produk |
| GET | `/branches.php` | Mengambil daftar lokasi, jam operasional, telepon, dan koordinat cabang |

## Cara Instalasi & Menjalankan Frontend

### Prasyarat
- Node.js versi 18 atau lebih baru
- Ionic CLI, pasang dengan `npm install -g @ionic/cli`

### Menjalankan di Lokal
1. Clone repository:
   ```bash
   git clone https://github.com/michaeljaya/Warnet_SIMOBILE.git
   ```
2. Masuk ke folder project:
   ```bash
   cd Warnet_SIMOBILE
   ```
3. Pasang seluruh dependency:
   ```bash
   npm install --force
   ```
4. Jalankan server pengembangan:
   ```bash
   ionic serve
   ```
5. Buka `http://localhost:8100` di browser.

### Build & Deploy PWA ke Server
1. Buat build produksi dengan base href root domain:
   ```bash
   npx.cmd ng build --configuration production --base-href=/
   ```
   *(Di Command Prompt bisa memakai `npx`, atau jalankan langsung dengan `node .\node_modules\@angular\cli\bin\ng.js build --configuration production --base-href=/`.)*
2. Upload seluruh isi folder `www/` ke direktori web PWA di server.
3. Aplikasi bisa diakses dan dipasang ke homescreen melalui `https://pwa160424096.ubaya.fun/`.

## Daftar Fitur

| No | Fitur | Keterangan |
|---|---|---|
| 1 | Navigasi tab & side menu | 4 tab bawah (Dashboard, Produk, Transaksi, Profil) dan menu samping (Pengaturan, Tambah Produk, Lokasi Cabang, Tentang Aplikasi, Status Koneksi) |
| 2 | Dashboard | Menampilkan total produk, total transaksi, pendapatan harian, produk terlaris, banner status offline, dan tombol ke Peta Cabang |
| 3 | Katalog & filter produk | Pencarian produk dengan `ngModel`, filter kategori dengan `ion-segment`, indikator sisa stok dikurangi isi keranjang, serta fallback ke cache IndexedDB saat offline |
| 4 | Detail, edit, & hapus produk | Menampilkan deskripsi, harga beli, harga jual, keuntungan, stok, tombol keranjang, tombol edit, dan tombol hapus permanen via API |
| 5 | Tambah & edit produk + kamera | Form dengan validasi tiap input, pilihan Link URL atau foto kamera/galeri (`@capacitor/camera`), batas resolusi 1024px, penanganan izin ditolak, dan antrean offline saat internet mati |
| 6 | Keranjang & checkout | Data keranjang disimpan di `localStorage`, tersinkronisasi dengan harga/stok terbaru saat katalog dimuat, pilih cabang tujuan, isi data pelanggan, lalu kirim transaksi ke `new_transaction.php` |
| 7 | Riwayat transaksi (Nested JSON) | Daftar transaksi dari server/cache; klik item untuk melihat rincian pelanggan, cabang, metode pembayaran, daftar barang, dan total pembayaran |
| 8 | Peta lokasi cabang | Menampilkan 3 lokasi cabang di peta OpenStreetMap via Leaflet dengan marker khusus (`marker-toko.png`), popup detail cabang, fokus klik dari daftar, dan posisi GPS user |
| 9 | Mode offline & auto-sync | Menangkap event `online` dan `offline` pada browser, menampilkan toast notifikasi, menyimpan produk baru ke IndexedDB saat offline, dan otomatis mengirimnya ketika internet tersambung |
| 10 | Pengaturan & tema | Toggle tunggal Mode Malam (default Mode Terang), tampilan waktu sinkronisasi terakhir dalam format lokal, tombol sinkronisasi manual, dan tombol kosongkan cache IndexedDB |
| 11 | PWA & offline fallback | Bisa dipasang ke homescreen dengan ikon `SIMOBILE`, menampilkan splash screen 1,5 detik saat awal dibuka, halaman `/offline` saat aplikasi dibuka tanpa cache maupun koneksi, serta `public/offline.html` |
| 12 | Halaman profil & tentang | Profil Toko Makmur Jaya dengan dialog konfirmasi logout serta daftar anggota kelompok |

## Teknologi yang Digunakan
- Ionic Framework: `@ionic/angular` (`^9.0.0`)
- Angular: `22.0.1` (`@angular/core`, `@angular/service-worker`)
- Capacitor: `8.5.2` (`@capacitor/camera` `^8.2.6`, `@ionic/pwa-elements` `^3.4.0`)
- IndexedDB wrapper: `dexie` (`^4.4.7`)
- Peta: `leaflet` (`^1.9.4`)
- Backend: PHP dan MySQL (`mysqli`)

## Struktur Folder Utama

```text
Warnet_SIMOBILE/
├── public/
│   ├── icons/                 # Ikon untuk PWA
│   ├── manifest.webmanifest   # Konfigurasi nama, warna tema, dan ikon PWA
│   └── offline.html           # Fallback HTML statis saat offline
├── src/
│   ├── app/
│   │   ├── services/          # Service API & penyimpanan lokal (product, cart, transaction, dexie)
│   │   ├── dashboard/         # Ringkasan produk, transaksi, dan pendapatan harian
│   │   ├── produk/            # Daftar produk, pencarian, filter kategori, dan cache offline
│   │   ├── produkdetail/      # Detail produk (:id) dan hapus produk via API
│   │   ├── produkform/        # Form tambah produk + kamera & antrean offline
│   │   ├── produkedit/        # Form edit produk (:id) + ganti foto kamera
│   │   ├── transaksi/         # Keranjang belanja (localStorage) & checkout ke API
│   │   ├── riwayattransaksi/  # Daftar & detail riwayat transaksi Nested JSON
│   │   ├── cabang/            # Peta lokasi cabang toko dengan Leaflet & GPS
│   │   ├── offline/           # Halaman status & fallback saat offline total
│   │   ├── pengaturan/        # Toggle Mode Malam, waktu sync, sync manual, reset cache
│   │   ├── profil/            # Profil toko dan konfirmasi logout
│   │   ├── tentang/           # Informasi aplikasi dan anggota kelompok
│   │   ├── app.component.*    # Root component (splash screen, menu, tab, listener jaringan)
│   │   └── app-routing.module.ts
│   ├── assets/                # Placeholder produk, favicon, foto profil, marker peta
│   ├── environments/          # Konfigurasi URL REST API (dev & prod)
│   ├── theme/                 # Warna tema hijau-kuning & Mode Malam
│   └── global.scss            # Animasi fade-in/slide-up, CSS Leaflet, dan splash screen
├── angular.json               # Konfigurasi build, aset PWA, dan service worker
└── ngsw-config.json           # Aturan caching Service Worker Angular (aset & API)
```

## Perubahan yang dilakukan dari projek UTS untuk projek UAS:

1. Mengganti seluruh data dummy in-memory di `ProductService` dan `TransactionService` dengan REST API PHP dan database MySQL (`simobile_api`).
2. Menambahkan endpoint transaksi Nested JSON (`transactions.php`) yang mengembalikan data transaksi lengkap beserta objek pelanggan (`customer`), objek cabang (`branch`), dan daftar item barang (`items`).
3. Menghubungkan fitur tambah, ubah, detail, dan hapus produk langsung ke database server melalui API, ditambah validasi parameter `:id` pada halaman detail dan edit agar URL yang salah tidak memunculkan halaman kosong.
4. Menyimpan isi keranjang belanja, cabang yang dipilih kasir, waktu sinkronisasi terakhir, dan preferensi tema di `localStorage`.
5. Menyederhanakan pengaturan tema dari dua tombol (Mode Gelap dan Mode Terang) menjadi satu toggle Mode Malam, dengan Mode Terang sebagai tampilan bawaan.
6. Menambahkan fitur ambil foto dari kamera atau galeri di form tambah dan edit produk memakai Capacitor Camera, batas resolusi 1024px, penanganan ketika izin kamera ditolak (opsi beralih ke Link URL), dan upload foto Base64 ke server lewat `upload_image.php`.
7. Menambahkan penyimpanan lokal IndexedDB memakai Dexie.js (`Dexieservice`) untuk cache produk, riwayat transaksi, dan daftar cabang saat offline, serta antrean produk baru offline yang otomatis disinkronkan saat koneksi kembali menyala.
8. Mengubah aplikasi menjadi Progressive Web App (PWA) dengan `@angular/service-worker`, `manifest.webmanifest`, ikon berbagai ukuran, splash screen awal, dan halaman fallback `/offline` serta `offline.html`.
9. Menambahkan halaman Lokasi Cabang memakai Leaflet dan Geolocation GPS untuk menampilkan 3 titik cabang toko lengkap dengan popup alamat, jam buka, dan nomor telepon.
10. Menambahkan loading indicator, penanganan `try-catch-finally`, dan pesan error di setiap pemanggilan API.
