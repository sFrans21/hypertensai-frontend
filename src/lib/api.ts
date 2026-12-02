import type { AnalyzePayload, AnalyzeResponse } from "./types";
import type { Lang } from "./i18n";

const ENDPOINT_PATH = "/api/v1/analyze";

/** Kunci LocalStorage yang dipakai untuk menyimpan hasil analisis (sesuai PRD). */
export const STORAGE_KEY = "analysisResult";
export const FORM_KEY = "analysisInput";

/** Hasil yang disimpan ke LocalStorage: respons API + penanda apakah simulasi. */
export interface StoredResult extends AnalyzeResponse {
  _simulated?: boolean;
}

function isDemoMode(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "true";
}

/**
 * Memanggil endpoint backend untuk menganalisis risiko hipertensi.
 *
 * Mengembalikan objek respons yang sesuai kontrak API. Jika backend tidak
 * dapat dihubungi DAN mode demo aktif (NEXT_PUBLIC_DEMO_MODE=true), fungsi
 * mengembalikan hasil SIMULASI yang ditandai `_simulated: true` agar UI dapat
 * menampilkannya secara jujur sebagai data simulasi, bukan prediksi nyata.
 */
export async function analyzeRisk(
  payload: AnalyzePayload,
  lang: Lang = "id",
): Promise<StoredResult> {
  const t = (id: string, en: string) => (lang === "en" ? en : id);
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;

  if (!baseUrl) {
    if (isDemoMode()) return simulateResult(payload);
    throw new Error(
      t(
        "Konfigurasi NEXT_PUBLIC_API_URL belum diatur. Tambahkan di file .env.local.",
        "NEXT_PUBLIC_API_URL is not configured. Add it to the .env.local file.",
      ),
    );
  }

  const url = `${baseUrl.replace(/\/+$/, "")}${ENDPOINT_PATH}`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      throw new Error(
        t(
          `Server membalas dengan status ${res.status}.`,
          `The server responded with status ${res.status}.`,
        ),
      );
    }

    const json = (await res.json()) as AnalyzeResponse;

    if (!json?.data?.prediction) {
      throw new Error(
        t(
          "Format respons dari server tidak sesuai.",
          "The server response has an unexpected format.",
        ),
      );
    }

    return json;
  } catch (err) {
    // Jika mode demo aktif, jangan gagalkan alur presentasi — beri hasil simulasi.
    if (isDemoMode()) return simulateResult(payload);

    if (err instanceof TypeError) {
      // Kegagalan jaringan / CORS / server mati.
      throw new Error(
        t(
          "Tidak dapat terhubung ke server analisis. Pastikan backend berjalan dan NEXT_PUBLIC_API_URL benar.",
          "Cannot connect to the analysis server. Make sure the backend is running and NEXT_PUBLIC_API_URL is correct.",
        ),
      );
    }
    throw err instanceof Error
      ? err
      : new Error(
          t("Terjadi kesalahan tak terduga.", "An unexpected error occurred."),
        );
  }
}

// ----------------------------------------------------------------------------
// Mode DEMO — hanya untuk presentasi tanpa backend.
// Heuristik transparan & sederhana; HASIL TIDAK VALID secara medis.
// ----------------------------------------------------------------------------
function simulateResult(p: AnalyzePayload): StoredResult {
  let score = 0.12;
  if (p.age >= 45) score += 0.18;
  if (p.bmi >= 27) score += 0.15;
  if (p.has_tobacco === 1) score += 0.1;
  if (p.has_diabetes === 1) score += 0.15;
  if (p.has_high_cholesterol === 1) score += 0.12;
  if (p.has_fried_food === 1) score += 0.05;
  if (p.has_noodles === 1) score += 0.05;
  if (p.has_fast_food === 1) score += 0.05;

  const risk_score = Math.min(0.97, Math.max(0.03, score));
  const high = risk_score >= 0.5;

  const narrativeEn = high
    ? `Based on simulated data, your profile shows several factors that need attention.\n\nA combination of factors such as age, body mass index, and lifestyle contributes to this risk estimate. Consider consulting a healthcare professional to have your blood pressure checked directly.\n\nHelpful first steps: regular physical activity, reducing salt and processed food intake, and maintaining a healthy body weight.`
    : `Based on simulated data, your profile currently falls into a relatively low risk category.\n\nKeep up a healthy lifestyle: regular physical activity, a balanced diet, and good stress management.\n\nThis is an initial screening. Regular blood pressure checks are still recommended.`;

  const narrative = high
    ? `Berdasarkan data simulasi, profil Anda menunjukkan beberapa faktor yang perlu diperhatikan.\n\nKombinasi faktor seperti usia, indeks massa tubuh, dan gaya hidup berkontribusi pada estimasi risiko ini. Pertimbangkan untuk berkonsultasi dengan tenaga kesehatan untuk pemeriksaan tekanan darah secara langsung.\n\nLangkah awal yang dapat membantu: aktivitas fisik teratur, mengurangi konsumsi garam dan makanan olahan, serta menjaga berat badan ideal.`
    : `Berdasarkan data simulasi, profil Anda saat ini berada pada kategori risiko yang relatif rendah.\n\nTetap pertahankan gaya hidup sehat: aktivitas fisik rutin, pola makan seimbang, dan pengelolaan stres yang baik.\n\nSkrining ini bersifat awal. Pemeriksaan tekanan darah berkala tetap dianjurkan.`;

  return {
    status: "success",
    data: {
      prediction: {
        risk_score,
        risk_status: high ? "High Risk" : "Low Risk",
      },
      xai_analysis: {},
      clinical_narrative: narrative,
      clinical_narratives: { id: narrative, en: narrativeEn },
    },
    _simulated: true,
  };
}
