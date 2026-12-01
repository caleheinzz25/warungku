import {
  createRootRoute,
  Outlet,
  redirect,
  useLocation,
  useNavigate,
} from "@tanstack/solid-router";
import { createEffect, createSignal, onMount, Show } from "solid-js";
import { useKasbonStore } from "../store/kasbonStore";
import {
  getSessionUser,
  handleOAuthCallback,
  purgeLegacyDummyData,
} from "../services/database";
import { TopAppBar } from "../components/layout/TopAppBar";
import { BottomNavbar } from "../components/layout/BottomNavbar";
import { DesktopSidebar } from "../components/layout/DesktopSidebar";
import { SplashScreen } from "../components/layout/SplashScreen";
import { UniversalNotificationModal } from "../components/layout/UniversalNotificationModal";
import { useI18n } from "../i18n";
import { isOwnerAccess } from "../types";
import { getSavedLanguage, setAppLanguage } from "../utils/language";
import { initThemeListener } from "../utils/theme";
import "../App.css";

// Bersihkan data dummy lama dari local storage bila ada
purgeLegacyDummyData();

export const Route = createRootRoute({
  beforeLoad: ({ location }) => {
    const user = getSessionUser();
    const isAuth =
      location.pathname === "/login" || location.pathname === "/register";

    if (!user && !isAuth) {
      throw redirect({
        to: "/login",
      });
    }

    if (user && isAuth) {
      throw redirect({
        to: "/beranda",
      });
    }
  },
  component: RootComponent,
});

function RootComponent() {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useI18n();
  const [showSplash, setShowSplash] = createSignal(true);
  const {
    overdueCount,
    activeNotification,
    dismissNotification,
    showToast,
    currentUser,
    setCurrentUser,
    currentTokoName,
  } = useKasbonStore();

  onMount(async () => {
    initThemeListener();
    const initialLang = currentUser()?.language || getSavedLanguage();
    setAppLanguage(initialLang);

    (window as any).__onWarungkuDeepLink = async (deepLinkUrl: string) => {
      try {
        console.log("[DeepLink] Handling deep link URL:", deepLinkUrl);
        const res = await handleOAuthCallback(deepLinkUrl);
        if (!res.handled) return;
        if (res.success && res.user) {
          setCurrentUser(res.user);
          showToast(`Selamat datang, ${res.user.fullname}!`);
          window.dispatchEvent(new CustomEvent("warungku-session-changed"));
          navigate({ to: "/beranda", replace: true });
        } else if (res.message) {
          showToast(res.message);
        }
      } catch (err: any) {
        console.error("[DeepLink] Error handling deep link:", err);
      }
    };

    const res = await handleOAuthCallback();
    if (!res.handled) return;
    if (res.success && res.user) {
      setCurrentUser(res.user);
      showToast(`Selamat datang, ${res.user.fullname}!`);
      window.dispatchEvent(new CustomEvent("warungku-session-changed"));
      if (pathname() === "/login" || pathname() === "/register" || pathname() === "/") {
        navigate({ to: "/beranda", replace: true });
      }
    } else if (res.message) {
      showToast(res.message);
    }
  });

  const pathname = () => location().pathname;
  const isBeranda = () => pathname() === "/" || pathname() === "/beranda";
  const isKasir = () => pathname() === "/kasir" || pathname().startsWith("/kasir");
  const isProduk = () => pathname() === "/produk" || pathname().startsWith("/produk");
  const isCatatKasbon = () => pathname() === "/catat-kasbon" || pathname().startsWith("/catat-kasbon");
  const isProfile = () => pathname() === "/profile" || pathname().startsWith("/profile");
  const isStatistik = () =>
    pathname().startsWith("/profile/statistik") || pathname().startsWith("/statistik");
  const isHistory = () => pathname().startsWith("/profile/history");
  const isAuthPage = () => pathname() === "/login" || pathname() === "/register";

  createEffect(() => {
    const user = currentUser();
    const authPage = isAuthPage();
    if (user?.language && user.language !== getSavedLanguage()) {
      setAppLanguage(user.language);
    }
    if (!user && !authPage) {
      navigate({ to: "/login", replace: true });
    } else if (user && authPage) {
      navigate({ to: "/beranda", replace: true });
    }
  });
  const isBukuKasbon = () =>
    pathname() === "/buku-kasbon" ||
    pathname().startsWith("/buku-kasbon") ||
    pathname() === "/catat-kasbon" ||
    pathname().startsWith("/catat-kasbon");

  const pageSubtitle = () => {
    if (pathname().startsWith("/profile/staff")) return t("profile.manageStaff");
    if (pathname().startsWith("/profile/history")) {
      return isOwnerAccess(currentUser()?.role)
        ? t("profile.staffAuditLog")
        : t("profile.myActivityLog");
    }
    if (pathname().startsWith("/profile/statistik") || pathname().startsWith("/statistik")) {
      return t("profile.reports");
    }
    if (isProfile()) return t("profile.title");
    if (isBeranda()) return t("nav.beranda");
    if (isKasir()) return t("nav.kasir");
    if (isProduk()) return t("nav.produk");
    if (isCatatKasbon()) return t("beranda.catatBon");
    return t("nav.kasbon");
  };

  return (
    <div class={isAuthPage() ? "app-shell app-shell-auth" : "app-shell"}>
      <Show when={showSplash()}>
        <SplashScreen onFinish={() => setShowSplash(false)} />
      </Show>

      <Show when={!isAuthPage()}>
        <DesktopSidebar
          currentTokoName={currentTokoName()}
          isBeranda={isBeranda()}
          isProduk={isProduk()}
          isKasir={isKasir()}
          isBukuKasbon={isBukuKasbon()}
          isProfile={isProfile()}
          isStatistik={isStatistik()}
          isHistory={isHistory()}
          overdueCount={overdueCount()}
          user={currentUser()}
        />
      </Show>

      <div class="app-content-column">
        <Show when={!isAuthPage()}>
          <TopAppBar
            currentTokoName={currentTokoName()}
            pageSubtitle={pageSubtitle()}
            isCatatKasbon={isCatatKasbon()}
            isProfile={isProfile()}
            overdueCount={overdueCount()}
            user={currentUser()}
            onShowToast={showToast}
          />
        </Show>

        {/* Universal Centralized Notification Modal */}
        <UniversalNotificationModal
          notification={activeNotification()}
          onDismiss={() => dismissNotification()}
        />

        {/* Main Content */}
        <main class={isAuthPage() ? "app-main app-main-auth" : "app-main"}>
          <Show when={currentUser() || isAuthPage()}>
            <Outlet />
          </Show>
        </main>
      </div>

      <Show when={!isAuthPage()}>
        <BottomNavbar
          isBeranda={isBeranda()}
          isProduk={isProduk()}
          isKasir={isKasir()}
          isBukuKasbon={isBukuKasbon()}
          isProfile={isProfile()}
          overdueCount={overdueCount()}
        />
      </Show>
    </div>
  );
}
