import type { AnalyzePayload } from "./types";
import type { Lang, Text } from "./i18n";

// ============================================================================
// Metadata field formulir.
//
// `key`     -> nama kunci JSON yang dikirim ke API (TIDAK BOLEH diubah).
// `label`   -> teks ramah-pengguna, dwibahasa { id, en }.
// `code`    -> kode teknis variabel (dokumentasi internal; tidak ditampilkan).
// `kind`    -> "number" (input angka) atau "select" (dropdown).
// `options` -> daftar pilihan untuk dropdown.
//
// Makna variabel diturunkan dari dokumen Tugas Akhir (sumber data IFLS-5 /
// skala CES-D), bukan dari PRD, agar label formulir bermakna secara klinis.
// ============================================================================

/**
 * Field formulir di luar kontrak API (`AnalyzePayload`). Nilainya dipakai untuk
 * menurunkan fitur model sebelum dikirim, bukan dikirim langsung:
 *  - `weight_kg` & `height_cm` -> dihitung menjadi `bmi`.
 *  - `hard_act_last7d`, `moderate_act_last7d`, `walking_last7d` -> diturunkan
 *    menjadi `active_status` (aktif bila berat dan/atau sedang; kurang aktif
 *    bila hanya jalan kaki).
 */
export type ExtraFieldKey =
  | "weight_kg"
  | "height_cm"
  | "hard_act_last7d"
  | "moderate_act_last7d"
  | "walking_last7d";

export type FieldKey = keyof AnalyzePayload | ExtraFieldKey;

export interface SelectOption {
  value: number;
  label: Text;
}

export interface FieldDef {
  key: FieldKey;
  label: Text;
  code: string;
  hint?: Text;
  kind: "number" | "select";
  unit?: Text;
  min?: number;
  max?: number;
  step?: number;
  /** Jika true, field boleh dikosongkan (tidak wajib diisi). */
  optional?: boolean;
  options?: SelectOption[];
  /**
   * Tampilkan field hanya bila field lain bernilai tertentu (skip pattern
   * kuesioner). Field yang tersembunyi tidak divalidasi dan tidak wajib diisi.
   */
  showIf?: { key: FieldKey; equals: string };
}

export interface FormStep {
  id: string;
  title: Text;
  subtitle: Text;
  fields: FieldDef[];
}

const yesNo: SelectOption[] = [
  { value: 0, label: { id: "Tidak", en: "No" } },
  { value: 1, label: { id: "Ya", en: "Yes" } },
];

export const FORM_STEPS: FormStep[] = [
  {
    id: "demografi",
    title: { id: "Demografi & Fisik", en: "Demographics & Physical" },
    subtitle: { id: "Data dasar diri Anda.", en: "Your basic personal data." },
    fields: [
      {
        key: "age",
        label: {
          id: "Berapa usia Anda?",
          en: "How old are you?",
        },
        code: "age",
        kind: "number",
        unit: { id: "tahun", en: "years" },
        min: 1,
        max: 120,
        step: 1,
      },
      {
        key: "is_female",
        label: {
          id: "Apa jenis kelamin Anda?",
          en: "What is your sex?",
        },
        code: "is_female",
        kind: "select",
        options: [
          { value: 0, label: { id: "Laki-laki", en: "Male" } },
          { value: 1, label: { id: "Perempuan", en: "Female" } },
        ],
      },
      {
        key: "weight_kg",
        label: {
          id: "Berapa berat badan Anda?",
          en: "What is your body weight?",
        },
        code: "weight_kg",
        kind: "number",
        unit: { id: "kg", en: "kg" },
        min: 20,
        max: 300,
        step: 0.1,
      },
      {
        key: "height_cm",
        label: {
          id: "Berapa tinggi badan Anda?",
          en: "How tall are you?",
        },
        code: "height_cm",
        kind: "number",
        unit: { id: "cm", en: "cm" },
        min: 50,
        max: 250,
        step: 0.1,
      },
    ],
  },
  {
    id: "gaya-hidup",
    title: { id: "Gaya Hidup", en: "Lifestyle" },
    subtitle: {
      id: "Kebiasaan yang memengaruhi tekanan darah.",
      en: "Habits that affect blood pressure.",
    },
    fields: [
      {
        key: "has_tobacco",
        label: {
          id: "Apakah Anda pernah atau sedang aktif mengonsumsi tembakau (merokok, melinting, pipa, atau mengunyah)?",
          en: "Have you ever used, or do you currently use, tobacco (cigarettes, hand-rolled, pipe, or chewing)?",
        },
        code: "has_tobacco",
        kind: "select",
        options: yesNo,
      },
      {
        key: "has_fried_food",
        label: {
          id: "Dalam 7 hari terakhir, apakah Anda makan makanan yang digoreng (gorengan)?",
          en: "In the past 7 days, did you eat fried food?",
        },
        code: "fm02 (fmtype O)",
        kind: "select",
        options: yesNo,
      },
      {
        key: "has_noodles",
        label: {
          id: "Dalam 7 hari terakhir, apakah Anda makan mie instan?",
          en: "In the past 7 days, did you eat instant noodles?",
        },
        code: "fm02 (fmtype K)",
        kind: "select",
        options: yesNo,
      },
      {
        key: "has_fast_food",
        label: {
          id: "Dalam 7 hari terakhir, apakah Anda makan makanan cepat saji (misal: KFC, burger, pizza)?",
          en: "In the past 7 days, did you eat fast food (e.g., KFC, burgers, pizza)?",
        },
        code: "fm02 (fmtype L)",
        kind: "select",
        options: yesNo,
      },
    ],
  },
  {
    id: "aktivitas-fisik",
    title: { id: "Aktivitas Fisik", en: "Physical Activity" },
    subtitle: { id: "Aktivitas fisik responden", en: "Your physical activity" },
    fields: [
      {
        key: "hard_act_last7d",
        label: {
          id: "Selama 7 hari terakhir, apakah anda melakukan kegiatan fisik berat selama 10 menit berturut-turut?",
          en: "In the past 7 days, did you do vigorous physical activity for at least 10 minutes at a time?",
        },
        code: "hard_act_last7d",
        hint: {
          id: "Kegiatan fisik berat, yaitu kegiatan yang membuat anda bernafas jauh lebih berat dari biasanya, misal: mengangkat barang berat, menggali, mencangkul, bersepeda sambil membawa beban berat, dan sebagainya.",
          en: "Vigorous activity makes you breathe much harder than normal, e.g., lifting heavy loads, digging, hoeing, cycling while carrying a heavy load, and so on.",
        },
        kind: "select",
        options: yesNo,
      },
      {
        key: "moderate_act_last7d",
        label: {
          id: "Selama 7 hari terakhir, apakah anda melakukan kegiatan fisik sedang selama 10 menit berturut-turut?",
          en: "In the past 7 days, did you do moderate physical activity for at least 10 minutes at a time?",
        },
        code: "moderate_act_last7d",
        hint: {
          id: "Kegiatan fisik sedang, yaitu kegiatan yang membuat anda bernafas agak lebih berat dari biasanya, seperti mengangkat barang yang tidak terlalu berat, bersepeda dalam kecepatan biasa, atau mengepel lantai (tidak termasuk berjalan kaki).",
          en: "Moderate activity makes you breathe somewhat harder than normal, such as carrying light loads, cycling at a regular pace, or mopping the floor (not including walking).",
        },
        kind: "select",
        options: yesNo,
      },
      {
        key: "walking_last7d",
        label: {
          id: "Selama 7 hari terakhir, apakah anda melakukan jalan kaki selama 10 menit berturut-turut?",
          en: "In the past 7 days, did you walk for at least 10 minutes at a time?",
        },
        code: "walking_last7d",
        hint: {
          id: "jalan kaki, termasuk berjalan kaki di pekerjaan, di rumah, atau dari satu tempat ke tempat lain. Ini termasuk juga pada saat berekreasi, olahraga, atau di waktu luang).",
          en: "Walking includes walking at work, at home, or from place to place, as well as for recreation, sport, or leisure.",
        },
        kind: "select",
        options: yesNo,
      },
    ],
  },
  {
    id: "riwayat-medis",
    title: { id: "Riwayat Medis", en: "Medical History" },
    subtitle: { id: "Riwayat penyakit", en: "Your history of illness" },
    fields: [
      {
        key: "has_diabetes",
        label: {
          id: "Apakah Dokter/Paramedis/Perawat/Bidan pernah mengatakan bahwa Anda memiliki penyakit diabetes?",
          en: "Has a doctor/paramedic/nurse/midwife ever told you that you have diabetes?",
        },
        code: "has_diabetes",
        kind: "select",
        options: yesNo,
      },
      {
        key: "has_high_cholesterol",
        label: {
          id: "Apakah Dokter/Paramedis/Perawat/Bidan pernah mengatakan bahwa Anda memiliki kolesterol tinggi (Total atau LDL)?",
          en: "Has a doctor/paramedic/nurse/midwife ever told you that you have high cholesterol (total or LDL)?",
        },
        code: "has_high_cholesterol",
        kind: "select",
        options: yesNo,
      },
      {
        key: "has_kidney_disease",
        label: {
          id: "Apakah Dokter/Paramedis/Perawat/Bidan pernah mengatakan bahwa Anda memiliki penyakit ginjal?",
          en: "Has a doctor/paramedic/nurse/midwife ever told you that you have kidney disease?",
        },
        code: "has_kidney_disease",
        kind: "select",
        options: yesNo,
      },
      {
        key: "has_stroke",
        label: {
          id: "Apakah Dokter/Paramedis/Perawat/Bidan pernah mengatakan bahwa Anda memiliki penyakit stroke?",
          en: "Has a doctor/paramedic/nurse/midwife ever told you that you have had a stroke?",
        },
        code: "has_stroke",
        kind: "select",
        options: yesNo,
      },
    ],
  },
];

/** Semua field dalam urutan kontrak API. */
export const ALL_FIELDS: FieldDef[] = FORM_STEPS.flatMap((s) => s.fields);

/** Field yang sedang tampil menurut aturan `showIf` (skip pattern kuesioner). */
export function isFieldVisible(
  field: FieldDef,
  values: Record<string, string>,
): boolean {
  if (!field.showIf) return true;
  return values[field.showIf.key] === field.showIf.equals;
}

/** Nilai awal formulir kosong (string agar input terkontrol & mudah divalidasi). */
export function emptyFormValues(): Record<FieldKey, string> {
  return ALL_FIELDS.reduce(
    (acc, f) => {
      acc[f.key] = "";
      return acc;
    },
    {} as Record<FieldKey, string>,
  );
}

/**
 * Nilai input pengguna untuk sebuah fitur model, diformat untuk ditampilkan
 * di hasil analisis (mis. "30 tahun", "Laki-laki", "Cukup").
 * `bmi` dihitung dari berat & tinggi karena tidak diinput langsung.
 * Mengembalikan null jika data tidak tersedia.
 */
export function displayInputValue(
  featureKey: string,
  values: Record<string, string>,
  lang: Lang,
): string | null {
  if (featureKey === "bmi") {
    const weight = Number(values.weight_kg);
    const heightM = Number(values.height_cm) / 100;
    if (weight > 0 && heightM > 0)
      return (weight / (heightM * heightM)).toFixed(1);
    return null;
  }

  // `active_status` tidak diinput langsung — diturunkan dari pertanyaan aktivitas
  // fisik: aktif bila berat dan/atau sedang, kurang aktif bila hanya jalan kaki.
  if (featureKey === "active_status") {
    const hard = values.hard_act_last7d;
    const moderate = values.moderate_act_last7d;
    if (hard === "" && moderate === "") return null;
    const active = Number(hard) === 1 || Number(moderate) === 1;
    if (lang === "en") return active ? "Active" : "Less active";
    return active ? "Aktif" : "Kurang aktif";
  }

  const field = ALL_FIELDS.find((f) => f.key === featureKey);
  const raw = values[featureKey];
  if (!field || raw === undefined || raw === "") return null;

  if (field.kind === "select" && field.options) {
    const opt = field.options.find((o) => String(o.value) === raw);
    // Buang awalan skala numerik, mis. "3 — Cukup" -> "Cukup".
    if (opt) return opt.label[lang].replace(/^\d+\s*—\s*/, "").trim();
    return raw;
  }

  return field.unit ? `${raw} ${field.unit[lang]}` : raw;
}
