import { parsePhoneNumberFromString } from "libphonenumber-js/max";

export interface PhoneValidationResult {
  valid: boolean;
  normalized: string;
  e164: string;
  international: string;
  national: string;
  operator?: string;
  type?: string;
  error?: string;
}

const OPERATOR_PREFIX_MAP: Array<{ operator: string; prefixes: string[] }> = [
  {
    operator: "Telkomsel",
    prefixes: ["0811", "0812", "0813", "0821", "0822", "0823", "0851", "0852", "0853"],
  },
  {
    operator: "Indosat",
    prefixes: ["0814", "0815", "0816", "0855", "0856", "0857", "0858"],
  },
  {
    operator: "XL",
    prefixes: ["0817", "0818", "0819", "0859", "0877", "0878"],
  },
  {
    operator: "AXIS",
    prefixes: ["0831", "0832", "0833", "0838"],
  },
  {
    operator: "Tri (3)",
    prefixes: ["0895", "0896", "0897", "0898", "0899"],
  },
  {
    operator: "Smartfren",
    prefixes: ["0881", "0882", "0883", "0884", "0885", "0886", "0887", "0888", "0889"],
  },
];

/**
 * Mendeteksi nama operator seluler Indonesia berdasarkan prefix 4 digit (format 08xx).
 */
export function detectIndonesianOperator(nationalNumber: string): string | undefined {
  const digits = nationalNumber.replace(/\D/g, "");
  const local = digits.startsWith("62")
    ? `0${digits.slice(2)}`
    : digits.startsWith("0")
      ? digits
      : `0${digits}`;

  const prefix4 = local.slice(0, 4);
  for (const entry of OPERATOR_PREFIX_MAP) {
    if (entry.prefixes.includes(prefix4)) {
      return entry.operator;
    }
  }
  return undefined;
}

/**
 * Memvalidasi nomor telepon / WhatsApp Indonesia secara offline menggunakan libphonenumber-js
 * beserta verifikasi panjang digit, kode negara (+62), tipe nomor, dan prefix operator resmi.
 */
export function validateIndonesianPhone(
  rawInput: string,
  options?: { allowLandline?: boolean },
): PhoneValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalized: "",
      e164: "",
      international: "",
      national: "",
      error: "Nomor telepon tidak boleh kosong.",
    };
  }

  const parsed = parsePhoneNumberFromString(trimmed, "ID");
  if (!parsed || !parsed.isValid() || parsed.country !== "ID") {
    return {
      valid: false,
      normalized: trimmed,
      e164: "",
      international: "",
      national: "",
      error: "Format nomor telepon Indonesia tidak valid (periksa panjang digit dan awalan 08/+62).",
    };
  }

  const phoneType = parsed.getType();
  const isMobile = phoneType === "MOBILE" || phoneType === "FIXED_LINE_OR_MOBILE";

  if (!isMobile && !options?.allowLandline) {
    return {
      valid: false,
      normalized: trimmed,
      e164: parsed.number,
      international: parsed.formatInternational(),
      national: parsed.formatNational(),
      type: phoneType,
      error: "Nomor harus berupa nomor seluler / WhatsApp aktif (bukan telepon rumah/khusus).",
    };
  }

  const nationalDigits = `0${parsed.nationalNumber}`;
  const operator = isMobile ? detectIndonesianOperator(nationalDigits) : "Telepon Rumah";

  if (isMobile && !operator) {
    return {
      valid: false,
      normalized: nationalDigits,
      e164: parsed.number,
      international: parsed.formatInternational(),
      national: parsed.formatNational(),
      type: phoneType,
      error: `Prefix operator (${nationalDigits.slice(0, 4)}) tidak dikenali sebagai operator seluler resmi Indonesia.`,
    };
  }

  return {
    valid: true,
    normalized: nationalDigits,
    e164: parsed.number,
    international: parsed.formatInternational(),
    national: parsed.formatNational(),
    operator,
    type: phoneType,
  };
}
