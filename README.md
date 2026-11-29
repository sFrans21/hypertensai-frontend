# HypertensAI — Frontend

Antarmuka web responsif untuk **Sistem Prediksi Risiko Hipertensi
berbasis Explainable AI & Large Language Model**. Aplikasi mengirim 8 parameter
klinis & gaya hidup ke backend FastAPI, lalu menampilkan skor risiko dan narasi
medis dari LLM.

> Alat ini adalah **opini kedua untuk skrining awal** dan **bukan pengganti
> diagnosis dokter**.

## Tech stack

- **Next.js 14** (App Router) + **TypeScript**
- **Tailwind CSS 3.4**
- State: React Hooks (`useState`, `useEffect`) + **LocalStorage**
- Integrasi: `fetch` ke `POST {NEXT_PUBLIC_API_URL}/api/v1/analyze`

## Menjalankan secara lokal

```bash
npm install
cp .env.example .env.local   # lalu sesuaikan NEXT_PUBLIC_API_URL
npm run dev
```

Buka http://localhost:3000

### Variabel lingkungan

| Variabel                | Keterangan                                                             |
| ----------------------- | ---------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`   | URL dasar backend FastAPI (mis. `http://localhost:8000`).              |
| `NEXT_PUBLIC_DEMO_MODE` | `true` untuk hasil **simulasi** tanpa backend (untuk demo/presentasi). |

> **Mode Demo:** jika `NEXT_PUBLIC_DEMO_MODE=true`, aplikasi akan menampilkan
> hasil simulasi yang diberi label jelas **"DATA SIMULASI"** ketika backend tidak
> tersedia. Gunakan hanya untuk presentasi — hasil simulasi tidak valid secara
> medis. Untuk produksi, biarkan `false`.

## Struktur

```
src/
├─ app/
│  ├─ layout.tsx        Root layout (mobile constraint max-w-md)
│  ├─ page.tsx          Landing page
│  ├─ form/page.tsx     Wizard formulir 4 langkah (15 input → 12 fitur API)
│  ├─ result/
│  │  ├─ page.tsx        Halaman hasil (status, probabilitas, faktor risiko, narasi)
│  │  └─ XaiChart.tsx    Bar chart kontribusi SHAP per faktor
│  └─ globals.css
└─ lib/
   ├─ types.ts          Tipe kontrak API
   ├─ fields.ts         Metadata & label field formulir
   └─ api.ts            Logika fetch + penyimpanan LocalStorage
```

## Kontrak API

**Request** — `POST {NEXT_PUBLIC_API_URL}/api/v1/analyze` (JSON numerik, **12 fitur**,
urutan mengikuti `feature_names` model CatBoost):

```json
{
  "age": 45,
  "is_female": 0,
  "bmi": 26.4,
  "has_tobacco": 1,
  "has_diabetes": 0,
  "has_high_cholesterol": 1,
  "has_kidney_disease": 0,
  "has_stroke": 0,
  "has_fried_food": 1,
  "has_noodles": 1,
  "has_fast_food": 0,
  "active_status": 0
}
```

> Dua fitur diturunkan di sisi klien, tidak diinput langsung:
> - `bmi` dari berat (kg) & tinggi (cm).
> - `active_status` = 1 bila responden melakukan aktivitas fisik berat dan/atau sedang
>   dalam 7 hari terakhir, 0 bila hanya jalan kaki (kriteria Riskesdas 2013).
>
> `has_fried_food`, `has_noodles`, `has_fast_food` = 1 bila pernah dikonsumsi dalam
> 7 hari terakhir (IFLS-5 FM02), sama seperti data latih di `data_preparation_hipertensi.py`.
> Semua field biner wajib bernilai 0 atau 1; backend menolak nilai lain (HTTP 422).

**Response** — aplikasi merender `data.prediction`, `data.xai_analysis`, dan
`data.clinical_narrative`:

```json
{
  "status": "success",
  "data": {
    "prediction": { "risk_score": 0.3666, "risk_status": "Low Risk" },
    "xai_analysis": {
      "bmi": -0.2666,
      "has_high_cholesterol": 0.2456,
      "has_diabetes": 0.1768
    },
    "clinical_narrative": "Teks narasi medis berbahasa Indonesia…"
  }
}
```

> `xai_analysis` berisi nilai **SHAP bertanda** per fitur (positif = menaikkan
> risiko, negatif = menurunkan). `XaiChart` merender share `|SHAP|`-nya sebagai bar,
> dengan warna dari tanda nilai (merah = naik, hijau = turun).

Aturan warna kartu hasil: `Low Risk` → hijau, `High Risk` → merah, kategori lain
→ kuning.

## Deploy ke Vercel

1. Push repositori ini ke GitHub.
2. Impor di [vercel.com](https://vercel.com) (framework terdeteksi otomatis: Next.js).
3. Tambahkan Environment Variable `NEXT_PUBLIC_API_URL` (dan opsional
   `NEXT_PUBLIC_DEMO_MODE`).
4. Deploy.

> Pastikan backend FastAPI mengizinkan **CORS** dari domain frontend Anda.

## Catatan implementasi

- Label formulir diturunkan dari dokumen Tugas Akhir (sumber data IFLS-5) agar
  bermakna klinis; **nama kunci JSON tetap persis** sesuai kontrak.
- Formulir dibuat dalam bentuk **wizard 3 langkah** dengan validasi per langkah,
  sesuai kebutuhan "Wizard Form" pada PRD.
- Penjelasan XAI ditampilkan **dua lapis**: bar chart kontribusi SHAP
  (`XaiChart`) + narasi LLM berbahasa alami.
- Out of scope (sesuai PRD): autentikasi dan penyimpanan riwayat ke database.
