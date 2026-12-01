export type ThemePreference = "system" | "light" | "dark";

const THEME_STORAGE_KEY = "warungku_theme_preference";

export function getSavedThemePreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === "light" || raw === "dark" || raw === "system") {
      return raw;
    }
  } catch {}
  return "system";
}

export function resolveTheme(pref: ThemePreference = getSavedThemePreference()): "light" | "dark" {
  if (pref === "light" || pref === "dark") return pref;
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
}

export function applyTheme(pref: ThemePreference = getSavedThemePreference()): "light" | "dark" {
  const resolved = resolveTheme(pref);
  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = resolved;
    document.documentElement.style.colorScheme = resolved;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", resolved === "dark" ? "#062c1e" : "#0b6644");
    }
  }
  return resolved;
}

export function setThemePreference(pref: ThemePreference): "light" | "dark" {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, pref);
    } catch {}
  }
  return applyTheme(pref);
}

/**
 * Mengaktifkan sinkronisasi tema otomatis mengikuti pengaturan OS (prefers-color-scheme).
 */
export function initThemeListener(): () => void {
  applyTheme();
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onChange = () => {
    if (getSavedThemePreference() === "system") {
      applyTheme("system");
    }
  };
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
