# Ruang Fokus — Pixel Art Live Wallpaper

Live wallpaper desktop interaktif bergaya **Cozy Pixel Art** (tema Navy & Emas) yang dikemas dalam **satu file tunggal `index.html`** (HTML, CSS, dan JavaScript murni — tanpa framework eksternal dan tanpa aset gambar eksternal). Dirancang untuk langsung dipasang di **Lively Wallpaper (Windows)** maupun **Plash (macOS)**.

---

## Fitur Utama

### 1. Adegan Pixel Art Full-Bleed & Cuaca Real-Time
- **Resolusi Pixel Tajam & Dinamis:** Berbasis kanvas inti `288×216` (`image-rendering: pixelated`) yang otomatis meluas penuh (*full-bleed*) mengikuti rasio layar (`1440×900`, `1920×1080`, hingga layar ultrawide) tanpa bar hitam di pinggir dan tanpa memotong rak buku, jendela, maupun lampu.
- **Cuaca Asli Real-Time (Open-Meteo):** Langit dan cuaca di balik jendela berubah otomatis mengikuti waktu lokal, matahari terbit/terbenam, tutupan awan, kecepatan angin, dan kondisi cuaca nyata kota pilihanmu (cerah, berawan, kabut, gerimis, hujan, hujan deras, badai petir, salju, fajar, siang, senja, hingga malam berbintang).
- **Preview Suasana Manual:** Tersedia tombol cepat `Auto`, `Siang`, `Senja`, `Malam`, dan `Hujan`.
- **Lampu Meja Interaktif:** Klik lampu meja di dalam ilustrasi untuk menyalakan/mematikan pencahayaan hangat ruangan.

### 2. Bingkai Foto Asli & Bingkai Note Dinding
- **Bingkai Foto Tajam (Non-Pixel):** Klik bingkai foto di dinding atau tombol **`Foto`** untuk mengunggah foto favoritmu (`JPG`, `PNG`, `WebP`). Foto ditampilkan **tajam sesuai foto asli** (tidak diubah menjadi pixel) dengan pilihan pencahayaan *Asli Tajam* atau *Hangat Ruang*.
- **Bingkai Note Dinding:** Papan catatan tempel terpasang langsung di dinding ruangan pixel (di bawah bingkai foto). Klik papan catatan atau tombol **`+ Note`** untuk menambah, mengedit, mengganti warna (4 tema warna), atau menghapus catatan.

### 3. Maskot Interaktif "Oren" & Suara Lokal (Tanpa Server)
- Seekor kucing oranye pixel (**Oren**) yang berpindah secara berkala di 3 titik (*Rak Buku*, *Monitor*, *Lampu Belajar*), tidur (`Zzz`) pada malam hari (`22:00–05:00`), serta memunculkan efek kilau dan balon pesan semangat saat diklik.
- **Mode Suara Lokal:** Klik tombol **`Suara`** untuk mengaktifkan asisten suara Oren langsung di wallpaper tanpa server tambahan—membacakan briefing jam, cuaca live, dan sisa agenda dalam Bahasa Indonesia, serta mendukung perintah suara lokal (lampu, Pomodoro, mode langit, cuaca, waktu/weton, agenda, dan catatan).

### 4. Dashboard Produktivitas 3 Kolom + Area Shortcut Desktop
- **Panel Kiri:**
  - Sapaan sesuai jam (*Pagi/Siang/Sore/Malam*) dengan nama yang bisa diklik untuk diedit, jam digital realtime, dan tanggal Indonesia.
  - Kalender bulanan lengkap dengan tombol navigasi bulan + **Pasaran Jawa & Neptu Weton** akurat (patokan `17 Agustus 1945 = Jumat Legi`).
  - **Agenda / To-Do List** (tambah, centang selesai, hapus, penghitung progres).
  - **Catatan / Rumus Harian** dengan tombol ganti manual.
- **Panel Tengah:**
  - Kanvas ruang belajar pixel art full-bleed + bar kontrol cepat.
  - **Area Shortcut Desktop:** Kotak dashboard kosong khusus di bagian bawah tengah agar kamu bisa menata ikon aplikasi dan folder desktop Windows dengan rapi.
- **Panel Kanan:**
  - **Cuaca Live Open-Meteo** (tanpa API key, refresh otomatis) + modal ganti kota dengan pencarian Geocoding API & preset kota Indonesia.
  - **Timer Pomodoro** (`Fokus 25`, `Rehat 5`, `Rehat 15`) dengan progress bar, penghitung sesi harian, dan bunyi notifikasi lembut (Web Audio API).
  - **Countdown Jadwal Target** yang judul dan tanggalnya dapat diubah.
  - **Jurnal Singkat Harian** (tambah catatan bertanggal dan hapus).
- **Area Aman Taskbar Bawah (`50px`):** Menyisakan ruang bawah berwarna `#262B4A` agar panel tidak tertutup taskbar Windows, sekaligus menampilkan status lampu meja.
- **Simpan Otomatis:** Semua data tersimpan otomatis di `localStorage` dan tetap aman berjalan saat offline.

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

### 1. Berapa ukuran resolusi layar pixel-nya?
Resolusi dasar inti ruang pixel adalah **`288×216`** (rasio `4:3`). Saat dijalankan di layar laptop atau monitor yang lebih lebar (`1440×900`, `1920×1080`, hingga ultrawide `2560×1080`), ukuran kanvas logis otomatis meluas secara dinamis (tetap menjaga pixel kotak yang tajam) sehingga memenuhi seluruh area tengah dari ujung ke ujung tanpa bar hitam.

### 2. Apakah tinggal mengunggah file `index.html` saja ke Lively Wallpaper?
**Ya.** Seluruh tampilan, animasi kanvas, cuaca live Open-Meteo, bingkai foto, bingkai note, Pomodoro, kalender Weton, dan mode **Suara Lokal** berjalan 100% mandiri dari satu file `index.html` tanpa perlu menjalankan server lokal.

### 3. Kenapa tidak bisa mengetik memakai keyboard setelah dipasang di Lively Wallpaper?
Di **Lively Wallpaper (Windows)**, input keyboard memang **dimatikan secara default** (hanya klik mouse yang aktif) agar tidak bentrok dengan pintasan desktop Windows. Cara mengaktifkannya:
1. Buka aplikasi **Lively Wallpaper** → klik ikon **Settings (roda gigi)** di pojok kanan atas.
2. Buka tab **General (Umum)** → cari pengaturan **Wallpaper Input** (atau *Desktop Interaction*).
3. Ubah dari **Mouse** menjadi **Mouse + Keyboard**.

> **Catatan:** Pada beberapa versi Windows 11, fokus ketikan desktop terkadang tetap diprioritaskan ke Windows Explorer. Sebagai alternatif cepat, kamu juga bisa mengubah nama, kota, mode langit, lampu, dan foto lewat klik kanan wallpaper di Lively → **Customize Wallpaper** (memakai file `LivelyProperties.json`).

### 4. Bagaimana cara agar ikon aplikasi & folder desktop terlihat dan masuk ke kotak *Area Shortcut Desktop*?
Saat sudah dipasang melalui **Lively Wallpaper**, ikon desktop Windows berada di lapisan atas wallpaper. Agar terlihat dan bisa ditata ke dalam kotak kosong **Area Shortcut Desktop**:
1. Klik kanan di area kosong desktop Windows → pilih **View (Tampilan)** → pastikan **Show desktop icons (Tampilkan ikon desktop)** sudah tercentang.
2. Di menu **View (Tampilan)** yang sama, **hilangkan centang** pada **Auto arrange icons (Atur ikon secara otomatis)**.
3. Tarik dan lepas (*drag & drop*) ikon aplikasi dan folder desktop milikmu masuk tepat ke dalam kotak **Area Shortcut Desktop** di bagian bawah tengah wallpaper.

*(Pastikan file dipasang lewat aplikasi Lively Wallpaper, bukan hanya dibuka di jendela browser seperti Chrome/Edge.)*

### 5. Bagaimana cara mengganti foto bingkai dinding agar tidak menjadi pixel?
Klik tombol **`Foto`** di bawah kanvas (atau klik langsung bingkai foto di dinding pixel), pilih atau tarik file gambar (`JPG`, `PNG`, atau `WebP`), lalu klik **Simpan ke Bingkai**. Foto ditampilkan jernih sesuai resolusi aslinya di dalam bingkai kayu pixel dan ikut tertanam otomatis saat kamu mengunduh ulang `index.html` lewat menu **`? Pasang`**.

### 6. Apakah timer Pomodoro bisa berbunyi di speaker laptop saat waktu habis?
**Ya!** Ketika waktu Pomodoro habis, wallpaper otomatis membunyikan **3× nada bel harmonis yang jelas terdengar** (tanpa pengumuman suara). Kamu juga bisa langsung menguji bunyinya lewat tombol **`Bunyi`** di samping tombol *Ulang*.

Agar bunyi timer tetap terdengar di Windows saat kamu membuka aplikasi lain di atas Lively Wallpaper:
1. Buka **Lively Wallpaper** → **Settings (ikon roda gigi)** → tab **Audio**.
2. Pastikan **Master Volume** di atas `0%` dan atur **Audio Pause / Mute** agar **tidak membisukan wallpaper saat aplikasi lain fokus** (pilih *None* jika ingin alarm Pomodoro tetap terdengar saat sedang membuka Chrome/VS Code).

### 7. Bagaimana agar catatan & perubahan tidak ke-reset saat laptop dinyalakan ulang?
Wallpaper sudah memakai **penyimpanan ganda otomatis (`localStorage` + `IndexedDB`)** sehingga setiap catatan, agenda, jurnal, kota, countdown, dan foto bingkai tersimpan otomatis. Agar tidak pernah ke-reset saat laptop restart di **Lively Wallpaper**:
1. Buka **Lively Wallpaper** → **Settings (ikon roda gigi)** → tab **Wallpaper** → **Web Browser**, pastikan memilih **WebView2** (pada Lively versi Microsoft Store, **WebView2** sudah aktif secara default tanpa perlu diubah).
2. Simpan file `index.html` di **satu folder tetap** (mis. `Documents/Wallpaper/index.html`) dan jangan memindah atau mengimpor ulang file-nya.
3. Jika cache Lively tetap terbersihkan saat restart, gunakan tombol **`Backup (.json)` / `Muat (.json)`** di menu **`? Pasang`**, atau klik **`Unduh index.html`** untuk menanam semua catatan & foto terakhirmu secara permanen di dalam file wallpaper.

---

## Struktur File Utama

- `index.html` — File tunggal mandiri berisi seluruh kode HTML, CSS, dan JavaScript live wallpaper (siap pakai langsung di Lively Wallpaper / Plash).
- `src/utils/wallpaperLogic.ts` & `src/utils/wallpaperLogic.test.ts` — Unit test logika Weton Jawa, cuaca WMO, layout kanvas dinamis, perintah suara lokal, dan injeksi state.

---

## Lisensi

Bebas digunakan dan dimodifikasi untuk penggunaan pribadi maupun publikasi portofolio di GitHub.
