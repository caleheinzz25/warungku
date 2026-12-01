import { Show } from "solid-js";
import { Link } from "@tanstack/solid-router";
import { useI18n } from "../../i18n";
import { isOwnerAccess, type ActiveUser } from "../../types";
import logoUrl from "../../assets/logo.svg";

export interface DesktopSidebarProps {
  currentTokoName: string;
  isBeranda: boolean;
  isProduk: boolean;
  isKasir: boolean;
  isBukuKasbon: boolean;
  isProfile: boolean;
  isStatistik: boolean;
  isHistory: boolean;
  overdueCount: number;
  user: ActiveUser | null;
}

export function DesktopSidebar(props: DesktopSidebarProps) {
  const { t } = useI18n();

  return (
    <aside class="desktop-sidebar" aria-label="Navigasi Desktop">
      {/* Brand Header */}
      <div class="ds-brand-card">
        <div class="ds-brand-logo" style="padding: 0; background: transparent; box-shadow: none;">
          <img src={logoUrl} alt="Warungku" width="42" height="42" style="border-radius: 12px; display: block;" />
        </div>
        <div class="ds-brand-meta">
          <div class="ds-brand-name">WARUNGKU</div>
          <div class="ds-store-name">{props.currentTokoName || t("profile.noStore")}</div>
          <span class="kasir-buka-badge" style="margin-top: 4px;">
            <span class="kasir-dot" />
            {t("topbar.cashierOpen")}
          </span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav class="ds-nav-list">
        <div class="ds-nav-group-label">{t("sidebar.mainMenu")}</div>

        <Link
          to="/beranda"
          class={`ds-nav-item ${props.isBeranda ? "active" : ""}`}
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
            <path
              d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span>{t("nav.beranda")}</span>
        </Link>

        <Link
          to="/kasir"
          class={`ds-nav-item ${props.isKasir ? "active" : ""}`}
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="10" width="18" height="10" rx="2" stroke="currentColor" stroke-width="2" />
            <path d="M7 10V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v4M7 14h2M11 14h2M15 14h2" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          </svg>
          <span>{t("nav.kasir")}</span>
        </Link>

        <Link
          to="/produk"
          class={`ds-nav-item ${props.isProduk ? "active" : ""}`}
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="4" width="18" height="4" rx="1" stroke="currentColor" stroke-width="2" />
            <path d="M5 8v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8M10 12h4" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          </svg>
          <span>{t("nav.produk")}</span>
        </Link>

        <Link
          to="/buku-kasbon"
          class={`ds-nav-item ${props.isBukuKasbon ? "active" : ""}`}
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
            <path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2V4z" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
            <path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7V4z" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
          </svg>
          <span>{t("nav.kasbon")}</span>
          <Show when={props.overdueCount > 0}>
            <span class="ds-nav-badge">{props.overdueCount}</span>
          </Show>
        </Link>

        <Show when={isOwnerAccess(props.user?.role)}>
          <div class="ds-nav-group-label" style="margin-top: 12px;">{t("sidebar.reportsAudit")}</div>

          <Link
            to="/profile/statistik"
            class={`ds-nav-item ${props.isStatistik ? "active" : ""}`}
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
              <line x1="18" y1="20" x2="18" y2="10" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
              <line x1="12" y1="20" x2="12" y2="4" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
              <line x1="6" y1="20" x2="6" y2="14" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
            <span>{t("profile.reports")}</span>
          </Link>

          <Link
            to="/profile/history"
            class={`ds-nav-item ${props.isHistory ? "active" : ""}`}
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" />
              <polyline points="12 6 12 12 16 14" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
            <span>{t("profile.staffAuditLog")}</span>
          </Link>
        </Show>

        <div class="ds-nav-group-label" style="margin-top: 12px;">{t("sidebar.account")}</div>

        <Link
          to="/profile"
          class={`ds-nav-item ${props.isProfile && !props.isStatistik && !props.isHistory ? "active" : ""}`}
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            <circle cx="12" cy="7" r="4" stroke="currentColor" stroke-width="2" />
          </svg>
          <span>{t("nav.profil")}</span>
        </Link>
      </nav>

      {/* Bottom User Card */}
      <Show when={props.user}>
        {(usr) => (
          <Link to="/profile" class="ds-user-footer">
            <div class="ds-user-avatar">
              {(usr().fullname || usr().username || "WK").slice(0, 2).toUpperCase()}
            </div>
            <div class="ds-user-info">
              <div class="ds-user-name">{usr().fullname}</div>
              <div class="ds-user-role">
                {isOwnerAccess(usr().role) ? t("topbar.owner") : t("topbar.staff")}
              </div>
            </div>
          </Link>
        )}
      </Show>
    </aside>
  );
}
