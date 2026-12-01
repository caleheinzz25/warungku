import { useI18n } from "../i18n";

export interface LanguageOption {
  code: "id" | "en";
  name: string;
  nativeName: string;
  flag: string;
  description: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: "id",
    name: "Bahasa Indonesia",
    nativeName: "Bahasa Indonesia",
    flag: "🇮🇩",
    description: "Bahasa Utama (Default)",
  },
  {
    code: "en",
    name: "English",
    nativeName: "English",
    flag: "🇬🇧",
    description: "International English",
  },
];

export function normalizeLanguageCode(code?: string | null): "id" | "en" {
  return code === "en" ? "en" : "id";
}

export function getSavedLanguage(): "id" | "en" {
  if (typeof localStorage === "undefined") return "id";
  return normalizeLanguageCode(localStorage.getItem("warungku_app_lang"));
}

export function getLanguageOption(code: string): LanguageOption {
  const normalized = normalizeLanguageCode(code);
  return SUPPORTED_LANGUAGES.find((l) => l.code === normalized) || SUPPORTED_LANGUAGES[0];
}

export function setAppLanguage(langCode: string) {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return;
  const normalized = normalizeLanguageCode(langCode);

  try {
    const { setLanguage } = useI18n();
    setLanguage(normalized);
  } catch {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem("warungku_app_lang", normalized);
    }
  }

  if (typeof document !== "undefined") {
    document.documentElement.lang = normalized;
    document.documentElement.dir = "ltr";
  }
}
