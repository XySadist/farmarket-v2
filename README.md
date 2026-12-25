# Farmarket v2.0 — Earthy Botanical Redesign

**Live Demo:** https://farmarket-v2.raflymuhammad4498.workers.dev

Pengembangan ulang (*revamp*) proyek capstone **SIB Dicoding Cycle 6 — Team `C624-PS147`** (*Green Economy & Green Job*) menjadi **platform edukasi sayuran, panduan gizi, dan snapshot acuan harga pasar** berbasis **Astro + Tailwind CSS v4 + TypeScript**.

## Perubahan Desain Utama (Edisi Earthy Botanical)

- **Palet Warna Baru (Unik & Hangat):**
  - Background utama **Warm Cream / Linen** (`#F8F4EC`)
  - Hero & Trust Strip **Botanical Pine** (`#1D4433`)
  - Aksen & CTA utama **Terracotta Clay** (`#C95E2C`)
  - Kartu kategori & pilar edukasi bernuansa pastel bumi: Sage (`#E3EDE4`), Peach/Terracotta (`#F7E3D7`), Wheat/Ochre (`#F5E8C9`), Olive Cream (`#EAECDA`)
  - Badge harga **Acuan Pasar** (`#2A4D69` Slate Blue) vs **Estimasi Lokal** (`#1D4433` Botanical Pine)
- **Layout Terstruktur (Edukasi, Bukan Jualan):**
  - Hero split gelap dengan kolase produk lokal `.webp` & *floating pills* (`Edukasi Gizi`, `Snapshot Harga`, `Tips Simpan`) — tanpa kartu angka berikon.
  - **Pilih Kategori Sayuran** (5 kartu pastel interaktif yang langsung memfilter katalog).
  - **Katalog & Live Search Combobox** (pintasan `/`, saran terkelompok, URL sync, filter sumber harga, sort, dan preview modal).
  - **Daftar Simpanan Sayur (Bookmark Drawer):** pengganti ikon keranjang belanja, memakai `localStorage` murni untuk menyimpan bacaan/referensi sayuran.
  - **Split Banner Transparansi Data** + **Pencari Rekomendasi Berdasarkan Kebutuhan Gizi** (interaktif *client-side*).
  - **Artikel & Panduan Populer** lengkap dengan thumbnail foto `.webp` lokal.
  - **3 Pilar Edukasi** (`Kandungan Nutrisi`, `Tips Penyimpanan`, `Ide Olahan Sehat`) & **Trust Strip** di footer.

## Cara Menjalankan di Lokal (VS Code)

```bash
npm install
npm run dev
```

Buka `http://localhost:4321` di browser.

## Build Produksi & Deploy (Cloudflare Pages / Vercel)

```bash
npm run build
npm run preview
```

- **Build command:** `npm run build`
- **Build output directory:** `dist`

## Tim Pengembang Awal (C624-PS147)

- **Andi Surya** — `F4796YB056`
- **Nurrahman Aditya Budyanto** — `F2586YB398`
- **Muhammad Rafly Hidayat** — `F2586YB200`
- **Advisor:** Thingkilia Finnatia Husin
