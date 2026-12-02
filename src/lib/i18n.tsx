"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type Lang = "id" | "en";
/** Teks dwibahasa untuk data statis (mis. label field). */
export type Text = Record<Lang, string>;

const LANG_KEY = "lang";

const LangContext = createContext<{
  lang: Lang;
  setLang: (l: Lang) => void;
}>({ lang: "id", setLang: () => {} });

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("id");

  // shortcut: bahasa dibaca setelah hydrate, jadi pengguna EN sempat melihat ID sekilas; pindah ke cookie + render server bila itu mengganggu.
  useEffect(() => {
    try {
      if (localStorage.getItem(LANG_KEY) === "en") setLangState("en");
    } catch {
      /* abaikan */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  function setLang(l: Lang) {
    setLangState(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {
      /* abaikan */
    }
  }

  return (
    <LangContext.Provider value={{ lang, setLang }}>
      {children}
    </LangContext.Provider>
  );
}

/** `t("Beranda", "Home")` -> teks sesuai bahasa aktif. */
export function useLang() {
  const { lang, setLang } = useContext(LangContext);
  const t = (id: string, en: string) => (lang === "en" ? en : id);
  return { lang, setLang, t };
}

export function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div
      role="group"
      aria-label="Language"
      className="flex items-center gap-2 text-xs font-semibold text-muted"
    >
      <span>Language:</span>
      <div className="flex rounded-full border border-line bg-surface p-0.5 shadow-sm">
        {(["id", "en"] as const).map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={lang === l}
            onClick={() => setLang(l)}
            className={`rounded-full px-3 py-1 uppercase transition-colors duration-200 ${
              lang === l ? "bg-teal-500 text-white" : "hover:text-ink"
            }`}
          >
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}
