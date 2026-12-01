import { Show, createSignal, createMemo, onMount, onCleanup } from "solid-js";
import { Link } from "@tanstack/solid-router";
import { useI18n } from "../../i18n";

export interface BottomNavbarProps {
  isBeranda: boolean;
  isProduk: boolean;
  isKasir: boolean;
  isBukuKasbon: boolean;
  isProfile: boolean;
  overdueCount: number;
}

export function BottomNavbar(props: BottomNavbarProps) {
  const { t } = useI18n();
  let navRef: HTMLElement | undefined;
  const initialWidth = () =>
    typeof window !== "undefined"
      ? Math.max(300, Math.min(window.innerWidth, 460))
      : 390;
  const [navWidth, setNavWidth] = createSignal(initialWidth());

  const updateWidth = () => {
    if (navRef) {
      const w = navRef.getBoundingClientRect().width;
      if (w > 0) setNavWidth(Math.round(w));
    }
  };

  onMount(() => {
    updateWidth();
    window.addEventListener("resize", updateWidth);
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined" && navRef) {
      ro = new ResizeObserver(updateWidth);
      ro.observe(navRef);
    }
    onCleanup(() => {
      window.removeEventListener("resize", updateWidth);
      ro?.disconnect();
    });
  });

  const activeIndex = createMemo(() => {
    if (props.isBeranda) return 0;
    if (props.isProduk) return 1;
    if (props.isKasir) return 2;
    if (props.isBukuKasbon) return 3;
    if (props.isProfile) return 4;
    return 0;
  });

  // Responsive safe padding & true semicircle scoop parameters
  const pad = createMemo(() => (navWidth() < 370 ? 16 : 20));
  const rTop = createMemo(() => (navWidth() < 370 ? 12 : 16));
  const R = 30;
  const s = 36;
  const cy = 8;
  const c1 = 4.0;
  const c2 = 3.5;

  const tabWidth = createMemo(() => {
    const w = navWidth();
    return w > 2 * pad() ? (w - 2 * pad()) / 5 : 70;
  });

  const activeX = createMemo(() => pad() + (activeIndex() + 0.5) * tabWidth());

  // Mathematical true semicircle notch path conforming to the round active circle
  const notchPath = () =>
    `M -${s} -10 L -${s} 0 C -${s - c1} 0, -${R} ${cy - c2}, -${R} ${cy} A ${R} ${R} 0 0 0 ${R} ${cy} C ${R} ${cy - c2}, ${s - c1} 0, ${s} 0 L ${s} -10 Z`;

  return (
    <nav class="curved-bottom-nav" ref={navRef}>
      {/* 1. Curved Notch Masked Background (Docked Flat at Bottom, extended down to cover safe areas) */}
      <svg
        class="curved-nav-svg-bg"
        width="100%"
        height="120"
        fill="none"
      >
        <defs>
          <mask id="curved-nav-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="120">
            {/* Top corners rounded, bottom square extending fully down */}
            <rect x="0" y="0" width="100%" height="120" rx={rTop()} fill="#ffffff" />
            <rect x="0" y={rTop()} width="100%" height={120 - rTop()} fill="#ffffff" />
            <g
              style={{
                transform: `translateX(${activeX()}px)`,
                transition: "transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)",
              }}
            >
              {/* True semicircle scoop that roundly cradles the active circle */}
              <path d={notchPath()} fill="#000000" />
            </g>
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="120"
          fill="#0f172a"
          mask="url(#curved-nav-mask)"
        />
      </svg>

      {/* 2. Elevated Floating Circle with Active Icon (overlapping deeply into scoop) */}
      <div
        class="curved-nav-active-bubble"
        style={{
          transform: `translateX(calc(${activeX()}px - 26px))`,
          transition: "transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)",
        }}
      >
        <Show when={activeIndex() === 0}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z"
              stroke="#ffffff"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </Show>
        <Show when={activeIndex() === 1}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <rect
              x="3"
              y="4"
              width="18"
              height="4"
              rx="1"
              stroke="#ffffff"
              stroke-width="2.2"
            />
            <path
              d="M5 8v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8M10 12h4"
              stroke="#ffffff"
              stroke-width="2.2"
              stroke-linecap="round"
            />
          </svg>
        </Show>
        <Show when={activeIndex() === 2}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <rect
              x="3"
              y="10"
              width="18"
              height="10"
              rx="2"
              stroke="#ffffff"
              stroke-width="2.2"
            />
            <path
              d="M7 10V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v4M7 14h2M11 14h2M15 14h2"
              stroke="#ffffff"
              stroke-width="2.2"
              stroke-linecap="round"
            />
          </svg>
        </Show>
        <Show when={activeIndex() === 3}>
          <div class="curved-bubble-icon-wrap">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path
                d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2V4z"
                stroke="#ffffff"
                stroke-width="2.2"
                stroke-linejoin="round"
              />
              <path
                d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7V4z"
                stroke="#ffffff"
                stroke-width="2.2"
                stroke-linejoin="round"
              />
            </svg>
            <Show when={props.overdueCount > 0}>
              <span class="curved-bubble-badge">{props.overdueCount}</span>
            </Show>
          </div>
        </Show>
        <Show when={activeIndex() === 4}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"
              stroke="#ffffff"
              stroke-width="2.2"
              stroke-linecap="round"
            />
            <circle
              cx="12"
              cy="7"
              r="4"
              stroke="#ffffff"
              stroke-width="2.2"
            />
          </svg>
        </Show>
      </div>

      {/* 3. The 5 Interactive Navigation Tabs */}
      <div
        class="curved-nav-tabs"
        style={{
          left: `${pad()}px`,
          width: `calc(100% - ${2 * pad()}px)`,
        }}
      >
        {/* 1. Beranda */}
        <Link
          to="/beranda"
          class={`curved-nav-item ${props.isBeranda ? "active" : ""}`}
          title={t("nav.beranda")}
          aria-label={t("nav.beranda")}
        >
          <div class="curved-nav-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path
                d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </div>
        </Link>

        {/* 2. Produk */}
        <Link
          to="/produk"
          class={`curved-nav-item ${props.isProduk ? "active" : ""}`}
          title={t("nav.produk")}
          aria-label={t("nav.produk")}
        >
          <div class="curved-nav-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <rect
                x="3"
                y="4"
                width="18"
                height="4"
                rx="1"
                stroke="currentColor"
                stroke-width="2"
              />
              <path
                d="M5 8v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8M10 12h4"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
              />
            </svg>
          </div>
        </Link>

        {/* 3. Kasir */}
        <Link
          to="/kasir"
          class={`curved-nav-item ${props.isKasir ? "active" : ""}`}
          title={t("nav.kasir")}
          aria-label={t("nav.kasir")}
        >
          <div class="curved-nav-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <rect
                x="3"
                y="10"
                width="18"
                height="10"
                rx="2"
                stroke="currentColor"
                stroke-width="2"
              />
              <path
                d="M7 10V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v4M7 14h2M11 14h2M15 14h2"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
              />
            </svg>
          </div>
        </Link>

        {/* 4. Kasbon */}
        <Link
          to="/buku-kasbon"
          class={`curved-nav-item ${props.isBukuKasbon ? "active" : ""}`}
          title={t("nav.kasbon")}
          aria-label={t("nav.kasbon")}
        >
          <div class="curved-nav-icon">
            <div class="nav-icon-badge-wrap">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path
                  d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2V4z"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linejoin="round"
                />
                <path
                  d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7V4z"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linejoin="round"
                />
              </svg>
              <Show when={props.overdueCount > 0 && !props.isBukuKasbon}>
                <span class="nav-badge-orange">{props.overdueCount}</span>
              </Show>
            </div>
          </div>
        </Link>

        {/* 5. Profil */}
        <Link
          to="/profile"
          class={`curved-nav-item ${props.isProfile ? "active" : ""}`}
          title={t("nav.profil")}
          aria-label={t("nav.profil")}
        >
          <div class="curved-nav-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path
                d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
              />
              <circle
                cx="12"
                cy="7"
                r="4"
                stroke="currentColor"
                stroke-width="2"
              />
            </svg>
          </div>
        </Link>
      </div>
    </nav>
  );
}
