"use client";

import { displayInputValue } from "@/lib/fields";
import { useLang, type Text } from "@/lib/i18n";

// Label untuk 12 fitur model CatBoost (`best_hipertensi_model.pkl`). Kunci di
// sini harus sama persis dengan `feature_names` model agar hasil SHAP dari
// backend tampil dengan label yang mudah dibaca, bukan kunci mentah.
const FEATURE_LABELS: Record<string, Text> = {
  age: { id: "Usia", en: "Age" },
  is_female: { id: "Jenis kelamin", en: "Sex" },
  bmi: { id: "BMI", en: "BMI" },
  has_tobacco: { id: "Konsumsi tembakau", en: "Tobacco use" },
  has_diabetes: { id: "Riwayat Diabetes", en: "History of diabetes" },
  has_high_cholesterol: {
    id: "Riwayat Kolesterol tinggi",
    en: "History of high cholesterol",
  },
  has_kidney_disease: {
    id: "Riwayat Penyakit ginjal",
    en: "History of kidney disease",
  },
  has_stroke: { id: "Riwayat stroke", en: "History of stroke" },
  has_fried_food: { id: "Konsumsi gorengan", en: "Fried food intake" },
  has_noodles: { id: "Konsumsi mie instan", en: "Instant noodle intake" },
  has_fast_food: { id: "Konsumsi makanan cepat saji", en: "Fast food intake" },
  active_status: {
    id: "Status aktivitas fisik",
    en: "Physical activity status",
  },
};

const UP = "#DC2626"; // merah: menaikkan risiko
const DOWN = "#16A34A"; // hijau: menurunkan risiko

interface Factor {
  key: string;
  label: string;
  percent: number; // share magnitudo (0-100)
  color: string;
  input: string | null; // nilai input pengguna untuk fitur ini
}

export default function XaiChart({
  data,
  inputs,
}: {
  data: Record<string, number>;
  inputs?: Record<string, string>;
}) {
  const { lang, t } = useLang();
  const entries = Object.entries(data ?? {});
  const total = entries.reduce((s, [, v]) => s + Math.abs(v), 0);
  if (entries.length === 0 || total === 0) return null;

  const factors: Factor[] = entries
    .map(([key, value]) => ({
      key,
      label: FEATURE_LABELS[key]?.[lang] ?? key,
      percent: (Math.abs(value) / total) * 100,
      color: value > 0 ? UP : DOWN,
      input: inputs ? displayInputValue(key, inputs, lang) : null,
    }))
    .sort((a, b) => b.percent - a.percent);

  return (
    <section className="mt-6">
      <h2 className="text-sm font-bold uppercase tracking-wide text-muted">
        {t("Grafik/Chart Kontribusi Fitur", "Feature Contribution Chart")}
      </h2>

      <div className="mt-3 rounded-2xl border border-line bg-surface px-5 py-5">
        <BarView data={factors} t={t} />

        {/* Legenda arah */}
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-4">
          <span className="flex items-center gap-2 text-xs text-muted">
            <span
              className="inline-block h-3 w-3 rounded-sm"
              style={{ backgroundColor: DOWN }}
            />
            {t(
              "mendorong menjauhi risiko hipertensi",
              "pushes away from hypertension risk",
            )}
          </span>
          <span className="flex items-center gap-2 text-xs text-muted">
            <span
              className="inline-block h-3 w-3 rounded-sm"
              style={{ backgroundColor: UP }}
            />
            {t(
              "mendorong ke arah risiko hipertensi",
              "pushes toward hypertension risk",
            )}
          </span>
        </div>

        {/* <p className="mt-3 text-xs leading-relaxed text-muted">
          Persentase (%) pada Grafik/Chart Kontribusi Fitur menunjukkan porsi
          kontribusi atau seberapa besar pengaruh faktor tersebut dalam
          menentukan status risiko anda, bukan nilai risiko fitur itu sendiri.
          Warna menunjukkan arah: hijau menurunkan, merah menaikkan estimasi
          risiko. Ini bukan persentase risiko total Anda. pada frekuensi makan
          cepat saji dan mie instan, Konsumsi minimal 3 hari per minggu
          tergolong sering.",
        </p> */}
      </div>

      <ul className="mt-4 space-y-1.5 text-xs leading-relaxed text-muted list-disc list-inside">
        <li>
          <strong className="text-ink">
            {t(
              "Persentase di grafik kontribusi fitur",
              "The percentages in the feature contribution chart",
            )}
          </strong>{" "}
          {t(
            "menunjukkan porsi kontribusi faktor terhadap status risiko, bukan nilai risiko total Anda.",
            "show each factor's share of contribution to your risk status, not your total risk.",
          )}
        </li>
        <li>
          <strong className="text-ink">
            {t(
              "Warna pada persentase kontribusi fitur:",
              "Colors of the contribution percentages:",
            )}
          </strong>{" "}
          {t(
            "Hijau menurunkan estimasi risiko, sedangkan merah meningkatkan estimasi risiko.",
            "Green lowers the estimated risk, while red raises it.",
          )}
        </li>
      </ul>
    </section>
  );
}

function BarView({
  data,
  t,
}: {
  data: Factor[];
  t: (id: string, en: string) => string;
}) {
  const max = data[0]?.percent || 1; // skala relatif ke faktor terbesar
  return (
    <div className="space-y-4">
      {data.map((d) => (
        <div key={d.key}>
          {/* Baris 1: label (kiri) + persen (kanan, selalu sejajar) */}
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 font-medium text-ink">{d.label}</span>
            <span
              className="shrink-0 font-bold tabular-nums"
              style={{ color: d.color }}
            >
              {d.percent.toFixed(1)}%
            </span>
          </div>

          {/* Bar kontribusi */}
          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-line">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${(d.percent / max) * 100}%`,
                backgroundColor: d.color,
              }}
            />
          </div>

          {/* Baris keterangan: nilai input + arah pengaruh (satu baris penuh) */}
          <p className="mt-1.5 text-[11px] leading-snug text-muted">
            {d.input && (
              <span className="font-semibold text-ink">{d.input} — </span>
            )}
            {d.color === UP
              ? t(
                  "mendorong ke arah risiko hipertensi",
                  "pushes toward hypertension risk",
                )
              : t(
                  "mendorong menjauhi risiko hipertensi",
                  "pushes away from hypertension risk",
                )}
          </p>
        </div>
      ))}
    </div>
  );
}
