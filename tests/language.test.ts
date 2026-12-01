import { describe, it, expect, beforeEach } from "bun:test";

// Mock localStorage jika dijalankan terisolasi di bun test
if (typeof globalThis.localStorage === "undefined") {
  const store = new Map<string, string>();
  globalThis.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, String(v)),
    removeItem: (k: string) => store.delete(k),
    clear: () => store.clear(),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    length: store.size,
  } as any;
}

import {
  SUPPORTED_LANGUAGES,
  getSavedLanguage,
  getLanguageOption,
  setAppLanguage,
} from "../src/utils/language";
import { useI18n } from "../src/i18n";

describe("Fitur 8: Pemilih Bahasa & Integrasi Terjemahan (@solid-primitives/i18n)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("menyediakan daftar bahasa yang didukung yaitu Indonesia dan English", () => {
    const codes = SUPPORTED_LANGUAGES.map((l) => l.code);
    expect(codes).toEqual(["id", "en"]);
  });

  it("getSavedLanguage mengembalikan 'id' sebagai default jika belum diatur atau kode tidak didukung", () => {
    expect(getSavedLanguage()).toBe("id");
    localStorage.setItem("warungku_app_lang", "jw");
    expect(getSavedLanguage()).toBe("id");
  });

  it("getLanguageOption mengembalikan objek bahasa yang tepat berdasarkan kode", () => {
    const en = getLanguageOption("en");
    expect(en.name).toBe("English");
    expect(en.flag).toBe("🇬🇧");

    const id = getLanguageOption("id");
    expect(id.name).toBe("Bahasa Indonesia");
    expect(id.flag).toBe("🇮🇩");

    const unknown = getLanguageOption("xyz");
    expect(unknown.code).toBe("id");
  });

  it("setAppLanguage menyimpan preferensi bahasa ke localStorage", () => {
    setAppLanguage("en");
    expect(localStorage.getItem("warungku_app_lang")).toBe("en");
    expect(getSavedLanguage()).toBe("en");

    setAppLanguage("id");
    expect(localStorage.getItem("warungku_app_lang")).toBe("id");
    expect(getSavedLanguage()).toBe("id");
  });

  it("useI18n menghasilkan terjemahan yang sinkron sesuai bahasa yang dipilih", () => {
    const { setLanguage, t, tRaw } = useI18n();

    setLanguage("en");
    expect(t("profile.language")).toBe("Application Language");
    expect(t("profile.changeLanguage")).toBe("Change Language ›");
    expect(t("profile.active")).toBe("Active");
    expect(t("kasir.pageTitle")).toBe("Store Cashier");
    expect(tRaw("Keranjang kasir masih kosong")).toBe("Cashier cart is currently empty");

    setLanguage("id");
    expect(t("profile.language")).toBe("Bahasa Aplikasi");
    expect(t("profile.changeLanguage")).toBe("Ganti Bahasa ›");
    expect(t("profile.active")).toBe("Aktif");
    expect(t("kasir.pageTitle")).toBe("Kasir Warung");
  });
});
