import { describe, it, expect } from "bun:test";
import { validateIndonesianPhone, detectIndonesianOperator } from "../src/utils/phoneValidation";

describe("Validasi Nomor Telepon Indonesia (libphonenumber-js)", () => {
  it("menerima nomor seluler resmi Indonesia dan mendeteksi operator dengan benar", () => {
    const cases = [
      { input: "081234567890", op: "Telkomsel", e164: "+6281234567890" },
      { input: "+62 857-1234-5678", op: "Indosat", e164: "+6285712345678" },
      { input: "0818-1234-5678", op: "XL", e164: "+6281812345678" },
      { input: "083812345678", op: "AXIS", e164: "+6283812345678" },
      { input: "089612345678", op: "Tri (3)", e164: "+6289612345678" },
      { input: "088112345678", op: "Smartfren", e164: "+6288112345678" },
    ];

    for (const c of cases) {
      const res = validateIndonesianPhone(c.input);
      expect(res.valid).toBe(true);
      expect(res.operator).toBe(c.op);
      expect(res.e164).toBe(c.e164);
    }
  });

  it("menolak nomor dengan panjang digit tidak sesuai atau format asal ketik", () => {
    expect(validateIndonesianPhone("").valid).toBe(false);
    expect(validateIndonesianPhone("08123").valid).toBe(false);
    expect(validateIndonesianPhone("081234567890123456").valid).toBe(false);
    expect(validateIndonesianPhone("abcdefghij").valid).toBe(false);
  });

  it("menolak prefix yang bukan nomor seluler resmi Indonesia", () => {
    expect(validateIndonesianPhone("080012345678").valid).toBe(false);
    expect(validateIndonesianPhone("084112345678").valid).toBe(false);
    expect(detectIndonesianOperator("081234567890")).toBe("Telkomsel");
  });

  it("menolak nomor telepon rumah untuk HP/WA, namun mengizinkan jika allowLandline=true", () => {
    const mobileOnly = validateIndonesianPhone("0215551234");
    expect(mobileOnly.valid).toBe(false);

    const withLandline = validateIndonesianPhone("0215551234", { allowLandline: true });
    expect(withLandline.valid).toBe(true);
    expect(withLandline.operator).toBe("Telepon Rumah");
  });
});
