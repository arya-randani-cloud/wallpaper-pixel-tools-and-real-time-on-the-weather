# Ruang Fokus — Live Wallpaper & Sinkronisasi Web

Live wallpaper desktop interaktif bergaya **Cozy Navy & Emas** dengan animasi GIF dinamis sesuai jam & cuaca, font pixel pada jam/cuaca/timer, bingkai foto asli (non-pixel), serta **sinkronisasi cloud real-time** ke halaman kelola web (`/kelola`). Dirancang untuk dipasang langsung di **Lively Wallpaper (Windows)** maupun **Plash (macOS)** dan tetap dapat diunduh sebagai satu file mandiri `index.html`.

> **Info Sinkronisasi Cloud & Kelola Web (`/kelola`):**
> Sinkronisasi cloud real-time dan halaman kelola web (`/kelola`) sudah aktif untuk mengatur **Note**, **Agenda Harian**, **Jurnal Harian**, dan **nama sapaan** secara langsung. Cukup klik tombol **`Cloud`** pada wallpaper dan masuk dengan **akun Google yang sama** di halaman **`/kelola`** agar setiap perubahan otomatis tersimpan dan langsung muncul di wallpaper maupun di web (termasuk pada file `index.html` yang diunduh). Sebelum membagikan aplikasi ini ke orang lain, sebaiknya tinjau kembali aturan keamanan database (`firestore.rules`) agar tetap sesuai dengan kebutuhan Anda.

---

## Fitur Utama

### 1. Animasi GIF Real-Time Sesuai Jam & Cuaca + Mode Layar Luas
- **Sinkron Jam & Cuaca (Open-Meteo):** Adegan animasi GIF berganti otomatis mengikuti waktu lokal (Siang, Senja/Fajar, Malam) lengkap dengan efek cuaca nyata kota pilihanmu (cerah, berawan, kabut, gerimis, hujan, hujan deras, badai petir, hingga salju).
- **Preview Suasana Manual & Mode `Luas`:** Tersedia tombol cepat `Auto`, `Siang`, `Senja`, `Malam`, `Hujan`, serta tombol **`Luas`** untuk memperluas layar animasi secara penuh.
- **Tipografi Pixel:** Jam digital, suhu/info cuaca, timer Pomodoro, dan countdown menggunakan font pixel yang tajam.

### 2. Sinkronisasi Cloud & Halaman Kelola Web (`/kelola`)
- **Atur dari Browser atau HP:** Kelola **Note (Sticky Notes)**, **Agenda Harian**, **Jurnal Harian**, dan **Nama Sapaan** melalui halaman khusus **`/kelola`** kapan saja tanpa harus mengetik langsung di desktop wallpaper.
- **Tersinkron Otomatis Real-Time:** Klik tombol **`Cloud`** pada wallpaper lalu masuk dengan **akun Google yang sama** di wallpaper dan di halaman `/kelola`. Setiap perubahan otomatis tersimpan di Firebase Cloud Firestore dan langsung tampil di wallpaper maupun di web secara bersamaan.
- **Tetap Terhubung pada File Unduhan:** Saat kamu mengunduh file `index.html` melalui tombol **`? Pasang` → `Unduh index.html`**, seluruh aset GIF, foto bingkai, pengaturan lokal, dan konfigurasi cloud ikut tertanam di dalam file sehingga sinkronisasi web tetap berfungsi saat dipasang di Lively Wallpaper / Plash.
- **Salin Data Lokal ke Cloud:** Tersedia tombol satu klik (**Salin Data Lokal ke Cloud**) untuk memindahkan catatan, agenda, dan jurnal yang sebelumnya tersimpan lokal ke akun cloud milikmu.
- **Catatan Keamanan:** Sebelum membagikan aplikasi ini ke orang lain, sebaiknya tinjau kembali aturan keamanan database (`firestore.rules`) agar tetap sesuai dengan kebutuhan privasi dan akses Anda.

### 3. Bingkai Foto Asli (Non-Pixel)
- Klik bingkai foto pada wallpaper atau tombol **`Foto`** untuk mengunggah foto pribadi (`JPG`, `PNG`, `WebP`).
- Foto ditampilkan **jernih mengikuti gambar aslinya** (tidak dipikselkan) dan otomatis ikut tertanam saat kamu mengunduh `index.html`.

### 4. Dashboard Produktivitas 3 Kolom & Sticky Notes Mengambang
- **Panel Kiri:**
  - Sapaan sesuai jam (*Pagi/Siang/Sore/Malam*) dengan nama yang bisa diklik untuk diedit, jam digital pixel realtime, dan tanggal Indonesia.
  - Kalender bulanan lengkap dengan navigasi bulan + **Pasaran Jawa & Neptu Weton** akurat (patokan `17 Agustus 1945 = Jumat Legi`).
  - **Agenda Hari Ini** (tambah, centang selesai, hapus, penghitung progres — tersinkron ke `/kelola`).
  - **Catatan / Rumus Harian** dengan tombol ganti manual.
- **Panel Tengah:**
  - Adegan animasi GIF real-time + lapisan efek cuaca + bingkai foto + bar kontrol cepat (`Auto/Siang/Senja/Malam/Hujan`, `Luas`, `Foto`, `Suara`, `+ Note`, `Cloud`, `? Pasang`).
  - **Sticky Notes Mengambang (`+ Note`):** Dapat ditambah, digeser bebas (*drag & drop*), diganti warna (`gold`, `sage`, `sky`, `rose`), diedit, dan otomatis tersinkron ke halaman `/kelola`.
- **Panel Kanan:**
  - **Cuaca Live Open-Meteo** (tanpa API key, refresh otomatis) + modal ganti kota dengan pencarian Geocoding API & preset kota Indonesia.
  - **Timer Pomodoro** (`Fokus 25`, `Rehat 5`, `Rehat 15`) dengan progress bar, penghitung sesi harian, dan bunyi notifikasi lembut (Web Audio API).
  - **Countdown Jadwal Target** yang judul dan tanggalnya dapat diubah.
  - **Jurnal Singkat Harian** (tambah catatan bertanggal dan hapus — tersinkron ke `/kelola`).
- **Area Aman Taskbar Bawah (`50px`):** Menyisakan ruang bawah berwarna `#262B4A` agar panel tidak tertutup taskbar Windows.
- **Simpan Otomatis:** Data tetap tersimpan otomatis di `localStorage` untuk mode lokal/offline, dan tersinkron otomatis ke Cloud Firestore saat masuk dengan akun Google.

---

## Cara Menggunakan Sinkronisasi Web (`/kelola`)

1. Buka wallpaper, lalu klik tombol **`Cloud`** pada bar bawah layar animasi.
2. Klik **`Masuk dengan Google`** untuk mengaktifkan sinkronisasi cloud pada wallpaper.
3. Buka halaman **`/kelola`** (melalui tombol **`Buka Halaman Kelola Web`** atau salin link-nya untuk dibuka di browser / HP) lalu masuk menggunakan **akun Google yang sama**.
4. Tambahkan, ubah, centang, atau hapus **Note**, **Agenda Harian**, **Jurnal Harian**, maupun **Nama Sapaan** — semua perubahan otomatis tersimpan di cloud dan langsung terlihat di wallpaper secara real-time.
5. *(Opsional)* Jika sebelumnya kamu sudah memiliki catatan di mode lokal, klik **`Salin Data Lokal ke Cloud`** sekali untuk memindahkannya ke akun cloud.
6. *(Penting sebelum berbagi)* Tinjau kembali file `firestore.rules` dan `firebase-blueprint.json` sebelum membagikan aplikasi ini ke pengguna lain untuk memastikan aturan keamanan database sesuai dengan kebutuhan Anda.

---

## Cara Pasang sebagai Live Wallpaper

### Windows — Lively Wallpaper
1. Buka pratinjau aplikasi lalu sesuaikan nama, kota, foto bingkai, agenda, dan catatanmu terlebih dahulu (opsional).
2. Klik tombol **`? Pasang`** di bawah kanvas, lalu klik **`Unduh index.html`**. Seluruh pengaturan terakhirmu beserta foto bingkai akan **otomatis tertanam** di dalam file tersebut.
3. Simpan file `index.html` di folder permanen (mis. `Documents/Wallpaper/index.html`).
4. Buka aplikasi **Lively Wallpaper**, klik ikon **`+ (Add Wallpaper)`**, lalu tarik dan lepas (*drag & drop*) file `index.html` ke Lively dan klik **OK**.
5. *(Opsional)* Klik **`LivelyProperties.json`** di menu `? Pasang` dan simpan di folder yang sama dengan `index.html` jika ingin mengatur nama, kota, langit, lampu, foto, atau suara lewat menu klik kanan **Customize Wallpaper** di Lively.

### macOS — Plash
1. Instal **Plash** dari Mac App Store dan simpan file `index.html` secara lokal.
2. Klik ikon Plash di menu bar → **Add Website** → pilih tab **Local File** → pilih `index.html`.
3. Aktifkan **Browsing Mode** di Plash saat ingin mengetik agenda, membuka bingkai note, atau mengganti kota.

---

## FAQ & Troubleshooting

### 1. Bagaimana animasi GIF menyesuaikan jam dan cuaca?
Wallpaper otomatis mengganti adegan GIF (**Siang**, **Senja/Fajar**, **Malam**) berdasarkan waktu lokal kota pilihanmu serta menambahkan lapisan efek cuaca langsung dari **Open-Meteo** (cerah, berawan, kabut, gerimis, hujan, badai petir, atau salju). Kamu juga bisa mengganti suasana secara manual lewat tombol `Auto`, `Siang`, `Senja`, `Malam`, `Hujan`, atau memperluas tampilannya dengan tombol **`Luas`**.

### 2. Apakah tinggal mengunggah file `index.html` saja ke Lively Wallpaper?
**Ya.** Seluruh tampilan, 3 animasi GIF tertanam, cuaca live Open-Meteo, bingkai foto, sticky notes, Pomodoro, kalender Weton, dan sinkronisasi **Cloud Firestore** berjalan mandiri dari satu file `index.html` yang diunduh melalui menu **`? Pasang` → `Unduh index.html`**.

### 3. Kenapa tidak bisa mengetik memakai keyboard setelah dipasang di Lively Wallpaper?
Di **Lively Wallpaper (Windows)**, input keyboard memang **dimatikan secara default** (hanya klik mouse yang aktif) agar tidak bentrok dengan pintasan desktop Windows. Cara termudah untuk tetap mengelola **Note**, **Agenda Harian**, dan **Jurnal Harian** adalah membuka halaman **`/kelola`** di browser atau HP dengan akun Google yang sama—semua perubahan akan otomatis muncul di wallpaper secara real-time.

Jika tetap ingin mengetik langsung di desktop melalui Lively Wallpaper:
1. Buka aplikasi **Lively Wallpaper** → klik ikon **Settings (roda gigi)** di pojok kanan atas.
2. Buka tab **General (Umum)** → cari pengaturan **Wallpaper Input** (atau *Desktop Interaction*).
3. Ubah dari **Mouse** menjadi **Mouse + Keyboard**.

### 4. Bagaimana cara mengganti foto bingkai dinding agar tidak menjadi pixel?
Klik tombol **`Foto`** di bawah layar animasi (atau klik langsung bingkai foto pada wallpaper), lalu pilih atau tarik file gambar (`JPG`, `PNG`, atau `WebP`). Foto ditampilkan jernih sesuai resolusi aslinya (tidak dipikselkan) dan ikut tertanam otomatis saat kamu mengunduh ulang `index.html` lewat menu **`? Pasang`**.

### 5. Apakah timer Pomodoro bisa berbunyi di speaker laptop saat waktu habis?
**Ya!** Ketika waktu Pomodoro habis, wallpaper otomatis membunyikan nada bel harmonis lembut menggunakan Web Audio API. Agar bunyi timer tetap terdengar di Windows saat kamu membuka aplikasi lain di atas Lively Wallpaper:
1. Buka **Lively Wallpaper** → **Settings (ikon roda gigi)** → tab **Audio**.
2. Pastikan **Master Volume** di atas `0%` dan atur **Audio Pause / Mute** ke **None** agar wallpaper tidak dibisukan saat aplikasi lain sedang aktif.

### 6. Bagaimana agar catatan & perubahan tidak ke-reset saat laptop dinyalakan ulang?
Aktifkan **Sinkronisasi Cloud** lewat tombol **`Cloud`** di wallpaper lalu masuk dengan akun Google milikmu. Seluruh **Note**, **Agenda Harian**, **Jurnal Harian**, dan **Nama Sapaan** akan tersimpan aman di Cloud Firestore dan otomatis dimuat kembali setiap kali wallpaper dibuka, meskipun cache lokal browser/Lively terbersihkan. Untuk mode offline/lokal, data tetap disimpan otomatis di `localStorage` (simpan file `index.html` di satu folder permanen seperti `Documents/Wallpaper/index.html` dan jangan memindah-mindahnya).

---

## Struktur File Utama

- `index.html` — Live wallpaper mandiri (HTML, CSS, JS, animasi GIF sesuai jam & cuaca, serta modul sinkronisasi Cloud Firestore).
- `kelola.html` & `src/components/WebManagerApp.tsx` — Halaman kelola web (`/kelola`) untuk mengatur Note, Agenda Harian, Jurnal Harian, dan Nama Sapaan secara real-time.
- `server.ts` — Server Express + Vite untuk melayani live wallpaper, halaman `/kelola`, endpoint `/api/standalone-html` (menanam aset GIF & konfigurasi cloud ke `index.html`), dan bridge suara.
- `firestore.rules` & `firebase-blueprint.json` — Skema data dan aturan keamanan Firebase Cloud Firestore (tinjau kembali sebelum dibagikan ke orang lain).
- `src/utils/wallpaperLogic.ts`, `src/utils/cloudSyncLogic.ts`, `src/utils/wallpaperLogic.test.ts`, & `firestore.rules.test.ts` — Logika inti dan unit test otomatis.

---

## Lisensi

Bebas digunakan dan dimodifikasi untuk penggunaan pribadi maupun publikasi portofolio di GitHub.
