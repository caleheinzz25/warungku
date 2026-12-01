import { Show } from "solid-js";
import type { UniversalNotification } from "../../store/kasbonStore";

interface UniversalNotificationModalProps {
  notification: UniversalNotification | null;
  onDismiss: () => void;
}

const TONE_LABELS: Record<UniversalNotification["tone"], string> = {
  success: "Berhasil",
  error: "Terjadi Kendala",
  warning: "Perhatian",
  info: "Pemberitahuan",
};

export function UniversalNotificationModal(props: UniversalNotificationModalProps) {
  return (
    <Show when={props.notification}>
      {(item) => {
        const tone = () => item().tone;
        const title = () => item().title || TONE_LABELS[tone()];

        return (
          <div
            class="unif-notif-backdrop"
            role="dialog"
            aria-modal="true"
            aria-live="assertive"
            onClick={() => props.onDismiss()}
          >
            <div
              class={`unif-notif-card unif-notif-${tone()}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div class={`unif-notif-icon unif-notif-icon-${tone()}`}>
                <Show when={tone() === "success"}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M20 6L9 17l-5-5"
                      stroke="currentColor"
                      stroke-width="2.4"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                </Show>
                <Show when={tone() === "error"}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2.2" />
                    <path
                      d="M15 9l-6 6M9 9l6 6"
                      stroke="currentColor"
                      stroke-width="2.2"
                      stroke-linecap="round"
                    />
                  </svg>
                </Show>
                <Show when={tone() === "warning"}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"
                      stroke="currentColor"
                      stroke-width="2.1"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                </Show>
                <Show when={tone() === "info"}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2.2" />
                    <path
                      d="M12 16v-4m0-4h.01"
                      stroke="currentColor"
                      stroke-width="2.2"
                      stroke-linecap="round"
                    />
                  </svg>
                </Show>
              </div>

              <div class="unif-notif-body">
                <h3 class="unif-notif-title">{title()}</h3>
                <p class="unif-notif-message">{item().message}</p>
              </div>

              <div class="unif-notif-actions" style={{ display: "flex", "flex-direction": "column", gap: "8px" }}>
                <Show when={item().actionLabel}>
                  <button
                    type="button"
                    class="unif-notif-btn"
                    style={{
                      background: "linear-gradient(135deg, #0b6644 0%, #059669 100%)",
                      color: "#ffffff",
                      "font-weight": "700",
                      "box-shadow": "0 2px 8px rgba(11, 102, 68, 0.25)",
                    }}
                    onClick={() => {
                      const act = item().onAction;
                      props.onDismiss();
                      if (act) act();
                    }}
                  >
                    {item().actionLabel}
                  </button>
                </Show>
                <button
                  type="button"
                  class={`unif-notif-btn unif-notif-btn-${tone()}`}
                  style={item().actionLabel ? { background: "transparent", color: "#64748b", border: "1px solid #cbd5e1" } : undefined}
                  onClick={() => {
                    const sec = item().onSecondaryAction;
                    props.onDismiss();
                    if (sec) sec();
                  }}
                >
                  {item().secondaryActionLabel || "Oke, Mengerti"}
                </button>
              </div>
            </div>
          </div>
        );
      }}
    </Show>
  );
}
