# Photobooth

Aplikasi web photobooth 100% client-side (tanpa login, tanpa database, tanpa watermark) yang dirancang responsif untuk Google Chrome di HP dan desktop.

## Fitur Utama

- **Live Camera Capture:** Preview mirror default kamera depan, tombol flip horizontal, switch kamera depan/belakang, timer countdown `3d`/`5d`, flash layar, dan retake per slot.
- **Upload Foto dari Galeri:** Multi-select maupun per slot (JPG/PNG/WebP, maks. 10 MB/file), otomatis center-crop proporsional dan downscale aman untuk memori HP.
- **5 Pilihan Layout:** Strip `1×4`, Strip `1×3`, Grid `2×2`, Single Foto `1×1`, dan `Polaroid` (dagu lebar klasik).
- **14 Filter Photobooth:** Normal, B&W Classic, B&W Contrast, B&W Soft, Vintage 90s, Sepia, Warm Film, Cool Tone, Pastel Soft, Dreamy Pink, Polaroid Matte, Golden Hour, Vivid Pop, dan Retro Green.
- **17 Frame Orisinal:** 3 frame Signature portofolio (**Gothic Rose**, **Aged Ash**, **Nocturne Tarot**) + 6 warna solid klasik + 8 motif grafis buatan kode (Film 35mm, Checker Mono, Polkadot Blush, Y2K Grid, Diary Garis, Retro Stripe, **Thermal Receipt**, **Retro OS**) + tanggal otomatis & caption opsional.
- **18 Stiker Orisinal:** SVG inline (Cute, Retro, Teks) dengan drag mouse/touch, resize, rotate, dan delete (maks. 15 stiker).
- **Clean Export PNG:** Ukuran asli HD atau format **Siap IG Story (9:16, 1080×1920)** tanpa watermark.
- **Privasi Penuh:** Seluruh pemrosesan berjalan di browser perangkat pengguna.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Build produksi:

```bash
npm run build
```

## Deploy ke GitHub + Vercel

1. Push folder ini ke repository GitHub.
2. Buka [Vercel](https://vercel.com) → **Add New Project** → impor repository GitHub.
3. Preset framework otomatis terdeteksi sebagai **Vite** (`npm run build`, output directory `dist`).
4. Klik **Deploy**. Aktifkan **Web Analytics** di dashboard Vercel jika ingin melihat statistik kunjungan non-PII.
