import { createSignal, onCleanup, onMount } from "solid-js";

export interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen(props: SplashScreenProps) {
  const [isLeaving, setIsLeaving] = createSignal(false);
  let leaveTimer: ReturnType<typeof setTimeout> | undefined;
  let doneTimer: ReturnType<typeof setTimeout> | undefined;

  const triggerExit = () => {
    if (isLeaving()) return;
    setIsLeaving(true);
    clearTimeout(leaveTimer);
    clearTimeout(doneTimer);
    doneTimer = setTimeout(() => {
      props.onFinish();
    }, 350);
  };

  onMount(() => {
    leaveTimer = setTimeout(() => {
      triggerExit();
    }, 1300);
  });

  onCleanup(() => {
    clearTimeout(leaveTimer);
    clearTimeout(doneTimer);
  });

  return (
    <div
      class={`splash-overlay ${isLeaving() ? "splash-leaving" : ""}`}
      onClick={triggerExit}
      role="status"
      aria-label="Memuat Warungku"
    >
      <div class="splash-bg-orb splash-bg-orb-top" />
      <div class="splash-bg-orb splash-bg-orb-bottom" />

      <div class="splash-center">
        <div class="splash-logo-stage">
          <div class="splash-pulse-ring" />
          <div class="splash-logo-box">
            <svg width="46" height="46" viewBox="0 0 24 24" fill="none">
              <path
                class="splash-logo-stroke"
                d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z"
                stroke="#ffffff"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </div>
        </div>

        <h1 class="splash-brand-title">WARUNGKU</h1>
        <p class="splash-brand-sub">Kasir Pintar • Buku Kasbon • Stok Warung</p>

        <div class="splash-progress-track">
          <div class="splash-progress-bar" />
        </div>
      </div>
    </div>
  );
}
