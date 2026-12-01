import { Show, createSignal } from "solid-js";
import type { InventoryProduct, VisualType } from "../../types";

export interface ProductThumbnailProps {
  type: InventoryProduct["visualType"] | VisualType;
  imageUrl?: string;
  alt?: string;
  size?: number;
  class?: string;
}

export function ProductThumbnail(props: ProductThumbnailProps) {
  const size = props.size || 56;
  const [imgError, setImgError] = createSignal(false);

  return (
    <div
      class={props.class || `prod-thumb thumb-${props.type}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        position: "relative",
        "border-radius": "12px",
        overflow: "hidden",
        display: "flex",
        "align-items": "center",
        "justify-content": "center",
        "flex-shrink": 0,
        background: props.imageUrl && !imgError() ? "#ffffff" : undefined,
      }}
    >
      <Show
        when={props.imageUrl && !imgError()}
        fallback={<ThumbnailSvg type={props.type} size={size} />}
      >
        <img
          src={props.imageUrl}
          alt={props.alt || "Foto Produk"}
          loading="lazy"
          onError={() => setImgError(true)}
          style={{
            width: "100%",
            height: "100%",
            "object-fit": "contain",
            background: "#ffffff",
          }}
        />
      </Show>
    </div>
  );
}

function ThumbnailSvg(props: { type: VisualType | string; size: number }) {
  const s = () => props.size;
  const t = () => props.type;

  return (
    <svg width={s()} height={s()} viewBox="0 0 56 56" fill="none">
      {/* 1. Beras */}
      {t() === "beras" && (
        <>
          <rect width="56" height="56" rx="12" fill="#78350f" />
          <rect x="6" y="36" width="44" height="14" rx="4" fill="#92400e" />
          <path
            d="M15 12h26l3 32H12l3-32z"
            fill="#f8fafc"
            stroke="#e2e8f0"
            stroke-width="1.5"
          />
          <rect x="17" y="19" width="22" height="10" rx="2" fill="#dcfce7" />
          <circle cx="28" cy="24" r="3" fill="#16a34a" />
          <path d="M20 34h16M22 38h12" stroke="#94a3b8" stroke-width="1.8" />
        </>
      )}

      {/* 2. Minyak Goreng */}
      {t() === "minyak" && (
        <>
          <rect width="56" height="56" rx="12" fill="#451a03" />
          <rect x="7" y="16" width="13" height="28" rx="3" fill="#f59e0b" />
          <rect x="21" y="14" width="14" height="30" rx="3" fill="#fbbf24" />
          <rect x="36" y="16" width="13" height="28" rx="3" fill="#f59e0b" />
          <rect x="9" y="23" width="9" height="8" rx="1" fill="#fef3c7" />
          <rect x="23" y="21" width="10" height="9" rx="1" fill="#fef3c7" />
          <rect x="38" y="23" width="9" height="8" rx="1" fill="#fef3c7" />
        </>
      )}

      {/* 3. Telur */}
      {t() === "telur" && (
        <>
          <rect width="56" height="56" rx="12" fill="#431407" />
          <ellipse cx="21" cy="24" rx="6" ry="7.5" fill="#fdba74" />
          <ellipse cx="34" cy="23" rx="6" ry="7.5" fill="#fb923c" />
          <ellipse cx="28" cy="28" rx="6.5" ry="8" fill="#fed7aa" />
          <ellipse cx="18" cy="31" rx="6" ry="7" fill="#f97316" />
          <ellipse cx="37" cy="31" rx="6" ry="7" fill="#fdba74" />
          <path
            d="M8 34c2 9 10 14 20 14s18-5 20-14H8z"
            fill="#78350f"
            stroke="#b45309"
            stroke-width="1.5"
          />
        </>
      )}

      {/* 4. Gula Pasir */}
      {t() === "gula" && (
        <>
          <rect width="56" height="56" rx="12" fill="#1e293b" />
          <rect
            x="15"
            y="10"
            width="26"
            height="36"
            rx="4"
            fill="#f8fafc"
            stroke="#cbd5e1"
            stroke-width="1.5"
          />
          <rect x="17" y="16" width="22" height="14" rx="2" fill="#84cc16" />
          <circle cx="28" cy="23" r="4" fill="#fef08a" />
          <path d="M20 35h16M23 39h10" stroke="#64748b" stroke-width="1.8" />
        </>
      )}

      {/* 5. Indomie & Mie Instan */}
      {t() === "indomie" && (
        <>
          <rect width="56" height="56" rx="12" fill="#7c2d12" />
          <rect x="8" y="12" width="40" height="32" rx="4" fill="#ffffff" />
          <path d="M8 16h40v9H8z" fill="#dc2626" />
          <path d="M8 25h40v4H8z" fill="#16a34a" />
          <ellipse cx="32" cy="35" rx="9" ry="5.5" fill="#fde047" />
          <circle cx="32" cy="34" r="2.5" fill="#f97316" />
        </>
      )}

      {/* 6. Gas Elpiji */}
      {t() === "gas" && (
        <>
          <rect width="56" height="56" rx="12" fill="#1e293b" />
          <path
            d="M22 12h12v6H22v-6z"
            stroke="#84cc16"
            stroke-width="2.5"
            fill="none"
          />
          <circle cx="28" cy="33" r="14" fill="#84cc16" />
          <ellipse cx="28" cy="29" rx="10" ry="5" fill="#a3e635" />
          <path d="M16 33h24" stroke="#dc2626" stroke-width="2" />
          <rect x="20" y="45" width="16" height="4" rx="2" fill="#4d7c0f" />
        </>
      )}

      {/* 7. Snack & Makanan Ringan */}
      {t() === "snack" && (
        <>
          <rect width="56" height="56" rx="12" fill="#78350f" />
          <circle cx="28" cy="28" r="17" fill="#d97706" />
          <circle
            cx="28"
            cy="28"
            r="14"
            fill="#f59e0b"
            stroke="#b45309"
            stroke-width="1.2"
            stroke-dasharray="2 3"
          />
          <circle cx="22" cy="23" r="2.5" fill="#451a03" />
          <circle cx="33" cy="22" r="2" fill="#451a03" />
          <circle cx="26" cy="31" r="2.5" fill="#451a03" />
          <circle cx="34" cy="33" r="2" fill="#451a03" />
          <circle cx="20" cy="33" r="1.8" fill="#451a03" />
        </>
      )}

      {/* 8. Minuman & Kopi */}
      {t() === "minuman" && (
        <>
          <rect width="56" height="56" rx="12" fill="#0369a1" />
          <rect x="18" y="16" width="20" height="28" rx="4" fill="#38bdf8" />
          <rect x="16" y="16" width="24" height="4" rx="2" fill="#0284c7" />
          <path
            d="M27 8l3 8"
            stroke="#f43f5e"
            stroke-width="3"
            stroke-linecap="round"
          />
          <circle cx="28" cy="30" r="5" fill="#ffffff" opacity="0.8" />
          <path d="M28 27v6M25 30h6" stroke="#0284c7" stroke-width="1.5" />
        </>
      )}

      {/* 9. Sabun & Kebersihan */}
      {t() === "sabun" && (
        <>
          <rect width="56" height="56" rx="12" fill="#0f766e" />
          <rect
            x="13"
            y="20"
            width="30"
            height="22"
            rx="7"
            fill="#2dd4bf"
            stroke="#14b8a6"
            stroke-width="1.5"
          />
          <rect x="17" y="24" width="22" height="14" rx="4" fill="#99f6e4" />
          <circle
            cx="16"
            cy="14"
            r="4.5"
            fill="#ccfbf1"
            stroke="#2dd4bf"
            stroke-width="1.5"
          />
          <circle
            cx="28"
            cy="11"
            r="3"
            fill="#ccfbf1"
            stroke="#2dd4bf"
            stroke-width="1.2"
          />
          <circle
            cx="39"
            cy="15"
            r="4"
            fill="#ccfbf1"
            stroke="#2dd4bf"
            stroke-width="1.5"
          />
        </>
      )}

      {/* 10. Rokok & Korek */}
      {t() === "rokok" && (
        <>
          <rect width="56" height="56" rx="12" fill="#1e293b" />
          <rect x="16" y="14" width="24" height="32" rx="3" fill="#dc2626" />
          <path d="M16 23h24v2H16z" fill="#991b1b" />
          <rect x="20" y="28" width="16" height="10" rx="1.5" fill="#fef2f2" />
          <circle cx="28" cy="33" r="3" fill="#b91c1c" />
        </>
      )}

      {/* 11. Roti & Kue */}
      {t() === "roti" && (
        <>
          <rect width="56" height="56" rx="12" fill="#78350f" />
          <path
            d="M14 24c0-7 8-11 14-11s14 4 14 11v16a3 3 0 01-3 3H17a3 3 0 01-3-3V24z"
            fill="#fde68a"
            stroke="#d97706"
            stroke-width="2"
          />
          <path
            d="M19 20c3-2 5-2 8 0M30 20c3-2 5-2 8 0"
            stroke="#b45309"
            stroke-width="2"
            stroke-linecap="round"
          />
          <rect x="18" y="27" width="20" height="10" rx="2" fill="#fbbf24" />
        </>
      )}

      {/* 12. Makanan Kaleng / Sarden */}
      {t() === "kaleng" && (
        <>
          <rect width="56" height="56" rx="12" fill="#334155" />
          <ellipse cx="28" cy="18" rx="13" ry="5" fill="#94a3b8" />
          <path
            d="M15 18v20c0 3 6 5 13 5s13-2 13-5V18z"
            fill="#64748b"
          />
          <ellipse cx="28" cy="38" rx="13" ry="4" fill="#475569" />
          <rect x="15" y="23" width="26" height="12" fill="#ea580c" />
          <ellipse
            cx="28"
            cy="18"
            rx="9"
            ry="3"
            fill="#cbd5e1"
            stroke="#475569"
            stroke-width="1"
          />
        </>
      )}

      {/* 13. Tepung & Terigu */}
      {t() === "tepung" && (
        <>
          <rect width="56" height="56" rx="12" fill="#854d0e" />
          <path
            d="M16 16h24l-3 28H19l-3-28z"
            fill="#fef3c7"
            stroke="#fde68a"
            stroke-width="1.5"
          />
          <path
            d="M14 16c4 3 8 3 14 0s10-3 14 0"
            stroke="#d97706"
            stroke-width="2"
            fill="none"
          />
          <rect x="20" y="24" width="16" height="12" rx="2" fill="#2563eb" />
          <path d="M24 30h8" stroke="#ffffff" stroke-width="2" />
        </>
      )}

      {/* 14. Bumbu Dapur & Sambal */}
      {t() === "bumbu" && (
        <>
          <rect width="56" height="56" rx="12" fill="#991b1b" />
          <path
            d="M21 16c2-4 12-4 14 0v22a3 3 0 01-3 3H24a3 3 0 01-3-3V16z"
            fill="#ef4444"
          />
          <rect x="25" y="11" width="6" height="6" fill="#15803d" rx="1" />
          <rect x="23" y="22" width="10" height="12" rx="2" fill="#fef08a" />
          <path
            d="M26 26c2 3 4 3 4 4"
            stroke="#dc2626"
            stroke-width="2"
            stroke-linecap="round"
          />
        </>
      )}

      {/* 15. Obat & Suplemen */}
      {t() === "obat" && (
        <>
          <rect width="56" height="56" rx="12" fill="#047857" />
          <rect
            x="16"
            y="22"
            width="24"
            height="14"
            rx="7"
            transform="rotate(-30 28 29)"
            fill="#38bdf8"
          />
          <path
            d="M16 22h12v14H16z"
            transform="rotate(-30 28 29)"
            fill="#ef4444"
          />
          <circle cx="28" cy="29" r="2.5" fill="#ffffff" />
          <path
            d="M28 11v6M25 14h6"
            stroke="#ffffff"
            stroke-width="2"
            stroke-linecap="round"
          />
        </>
      )}

      {/* 16. Air Galon & Mineral */}
      {t() === "air" && (
        <>
          <rect width="56" height="56" rx="12" fill="#0284c7" />
          <rect
            x="19"
            y="18"
            width="18"
            height="26"
            rx="4"
            fill="#e0f2fe"
            stroke="#38bdf8"
            stroke-width="1.5"
          />
          <rect x="24" y="12" width="8" height="6" rx="1" fill="#0369a1" />
          <path
            d="M28 24c-3 4-5 6-5 8a5 5 0 0010 0c0-2-2-4-5-8z"
            fill="#0284c7"
          />
        </>
      )}

      {/* 17. Custom / Barang Umum (Fallback) */}
      {(t() === "custom" ||
        ![
          "beras",
          "minyak",
          "telur",
          "gula",
          "indomie",
          "gas",
          "snack",
          "minuman",
          "sabun",
          "rokok",
          "roti",
          "kaleng",
          "tepung",
          "bumbu",
          "obat",
          "air",
        ].includes(t())) && (
        <>
          <rect width="56" height="56" rx="12" fill="#4338ca" />
          <rect
            x="14"
            y="18"
            width="28"
            height="24"
            rx="3"
            fill="#818cf8"
            stroke="#c7d2fe"
            stroke-width="1.5"
          />
          <path d="M14 26h28M28 18v24" stroke="#312e81" stroke-width="2" />
          <circle cx="28" cy="22" r="3" fill="#fbbf24" />
        </>
      )}
    </svg>
  );
}
