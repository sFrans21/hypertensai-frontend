// ============================================================================
// Kontrak data API HypertensAI.
// Struktur ini terikat secara absolut dengan backend FastAPI.
// JANGAN mengubah nama kunci (key) di bawah ini.
// ============================================================================

/**
 * Payload yang dikirim ke POST {NEXT_PUBLIC_API_URL}/api/v1/analyze
 *
 * Berisi TEPAT 12 fitur yang dipakai model (CatBoost `best_hipertensi_model.pkl`),
 * dengan urutan mengikuti `feature_names` model. Dua di antaranya adalah fitur
 * turunan yang dihitung di sisi klien, bukan diinput langsung:
 *  - `bmi`            <- berat (kg) dan tinggi (cm).
 *  - `active_status`  <- aktif (1) bila responden melakukan aktivitas fisik
 *                        berat dan/atau sedang, kurang aktif (0) bila hanya
 *                        aktivitas ringan (jalan kaki).
 * `has_fried_food`, `has_noodles`, `has_fast_food` = pernah (1) / tidak (0)
 * mengonsumsi dalam 7 hari terakhir (IFLS-5 FM02), sama seperti data latih.
 * Pertanyaan mentah penurunnya hanya dipakai di formulir, tidak dikirim ke API.
 */
export interface AnalyzePayload {
  age: number;
  is_female: number;
  bmi: number;
  has_tobacco: number;
  has_diabetes: number;
  has_high_cholesterol: number;
  has_kidney_disease: number;
  has_stroke: number;
  has_fried_food: number;
  has_noodles: number;
  has_fast_food: number;
  active_status: number;
}

export interface Prediction {
  risk_score: number; // 0..1
  risk_status: string; // "Low Risk" | "High Risk" | dst.
}

export interface AnalyzeData {
  prediction: Prediction;
  xai_analysis: Record<string, number>;
  clinical_narrative: string; // Bahasa Indonesia
  /** Narasi per bahasa; tidak ada pada respons backend versi lama. */
  clinical_narratives?: Partial<Record<"id" | "en", string>>;
}

export interface AnalyzeResponse {
  status: string; // "success"
  data: AnalyzeData;
}
