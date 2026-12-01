import { Show } from "solid-js";
import { Link, useNavigate } from "@tanstack/solid-router";
import { isOwnerAccess, type ActiveUser } from "../../types";
import { useI18n } from "../../i18n";

export interface TopAppBarProps {
  currentTokoName: string;
  pageSubtitle: string;
  isCatatKasbon: boolean;
  isProfile: boolean;
  overdueCount: number;
  user: ActiveUser | null;
  onShowToast: (msg: string) => void;
}

export function TopAppBar(props: TopAppBarProps) {
  const navigate = useNavigate();
  const { t } = useI18n();

  return (
    <header class="top-appbar">
      <div class="top-appbar-left">
        <Show
          when={props.isCatatKasbon || props.isProfile}
          fallback={
            <div class="store-brand-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z"
                  stroke="#ffffff"
                  stroke-width="2"
                  stroke-linejoin="round"
                />
              </svg>
            </div>
          }
        >
          <button
            type="button"
            class="icon-btn-plain"
            aria-label="Kembali"
            onClick={() => {
              if (
                typeof window !== "undefined" &&
                window.location.pathname.startsWith("/profile/")
              ) {
                navigate({ to: "/profile" });
              } else if (
                typeof window !== "undefined" &&
                (window.location.pathname === "/catat-kasbon" ||
                  window.location.pathname.startsWith("/catat-kasbon"))
              ) {
                navigate({ to: "/buku-kasbon" });
              } else {
                navigate({ to: "/beranda" });
              }
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M19 12H5M5 12L12 19M5 12L12 5"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>
        </Show>

        <div class="brand-block">
          <div class="brand-title-row">
            <span class="brand-name">{props.currentTokoName}</span>
            <span class="kasir-buka-badge">
              <span class="kasir-dot" />
              {t("topbar.cashierOpen")}
            </span>
          </div>
          <div class="brand-subtitle">{props.pageSubtitle}</div>
        </div>
      </div>

      <div class="top-appbar-right">
        <Show
          when={props.isCatatKasbon}
          fallback={
            <button
              type="button"
              class="bell-icon-btn"
              aria-label="Notifikasi"
              onClick={() =>
                props.onShowToast(
                  props.overdueCount > 0
                    ? `Ada ${props.overdueCount} pelanggan kasbon yang lewat jatuh tempo`
                    : "Semua tagihan kasbon warga aman / belum jatuh tempo"
                )
              }
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                <path
                  d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
                <path
                  d="M13.73 21a2 2 0 0 1-3.46 0"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </svg>
            </button>
          }
        >
          <button
            type="button"
            class="help-circle-btn"
            aria-label="Bantuan"
            onClick={() =>
              props.onShowToast(
                `Warungku: ${props.currentTokoName} • Semua catatan tersimpan aman`
              )
            }
          >
            ?
          </button>
        </Show>

        <Link
          to="/profile"
          class="profile-avatar-btn"
          title={`${props.user?.fullname || "Akun"} (${isOwnerAccess(props.user?.role) ? "Pemilik" : "Staff"})`}
        >
          <div class="profile-avatar">
            <Show
              when={isOwnerAccess(props.user?.role)}
              fallback={
                <svg width="32" height="32" viewBox="0 0 36 36" fill="none">
                  <rect width="36" height="36" rx="18" fill="#0284c7" />
                  <circle cx="18" cy="14" r="6" fill="#e0f2fe" />
                  <path d="M7 31c2-5.5 6.5-8 11-8s9 2.5 11 8" fill="#0369a1" />
                </svg>
              }
            >
              <svg width="32" height="32" viewBox="0 0 36 36" fill="none">
                <rect width="36" height="36" rx="18" fill="#d97706" />
                <circle cx="18" cy="14" r="6" fill="#fef3c7" />
                <path d="M7 31c2-5.5 6.5-8 11-8s9 2.5 11 8" fill="#1e3a8a" />
              </svg>
            </Show>
          </div>
        </Link>
      </div>
    </header>
  );
}
