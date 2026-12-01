import { Accessor } from "solid-js";
import { CustomerKasbon } from "../../store/kasbonStore";

interface PelangganHeaderCardProps {
  customer: Accessor<CustomerKasbon>;
}

export function PelangganHeaderCard(props: PelangganHeaderCardProps) {
  const cust = () => props.customer();

  return (
    <section class="wb-card detail-profile-card">
      <div class="dpc-top">
        <div
          class="dpc-avatar"
          style={{
            background: "#fed7aa",
            color: "#7c2d12",
          }}
        >
          {cust().initials}
        </div>

        <div class="dpc-info">
          <div class="dpc-name-row">
            <h1>{cust().name}</h1>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" stroke="#0b6644" stroke-width="2" />
              <path
                d="M8.5 12.5l2.2 2.2 4.8-4.8"
                stroke="#0b6644"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </div>

          <div class="dpc-phone-row">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
              <path
                d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"
                stroke="currentColor"
                stroke-width="2"
              />
            </svg>
            <span>{cust().phone}</span>
          </div>

          <div class="dpc-tetangga-badge">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
              <path
                d="M3 10L12 3l9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10z"
                stroke="#0b6644"
                stroke-width="2"
              />
            </svg>
            <span>
              {cust().addressLabel ||
                `Tetangga ${cust().rtBlok} • Pelanggan Setia`}
            </span>
          </div>
        </div>
      </div>

      {/* Red Overdue Banner */}
      <div class="dpc-alert-banner">
        <div class="dpc-alert-left">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" stroke="#b91c1c" stroke-width="2" />
            <polyline
              points="12 7 12 12 15 14"
              stroke="#b91c1c"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>
          <div>
            <div class="dpc-alert-title">
              {cust().dueStatus === "lewat"
                ? "Lewat Tempo 2 Hari"
                : cust().dueBadgeText}
            </div>
            <div class="dpc-alert-sub">Batas: {cust().dueLimitDate}</div>
          </div>
        </div>

        <span class="dpc-prioritas-pill">Prioritas</span>
      </div>
    </section>
  );
}
