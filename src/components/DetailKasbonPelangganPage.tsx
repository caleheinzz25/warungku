import { createMemo, createSignal, Show, onMount } from "solid-js";
import { Link, useNavigate } from "@tanstack/solid-router";
import {
  CustomerKasbon,
  formatRupiah,
  useKasbonStore,
} from "../store/kasbonStore";
import {
  PelangganHeaderCard,
  PelangganSisaCard,
  PelangganWaReminder,
  PelangganRincianBelanja,
  PelangganCicilanHistory,
  PelangganPayModal,
  PelangganBottomBar,
} from "./detail-kasbon";
import { useI18n } from "../i18n";

export default function DetailKasbonPelangganPage(props: {
  customerId: string;
}) {
  const navigate = useNavigate();
  const { t } = useI18n();
  const {
    customers,
    setSelectedCustomerId,
    payKasbon,
    showToast,
    syncWarungStoreWithDb,
  } = useKasbonStore();

  onMount(() => {
    syncWarungStoreWithDb();
  });

  const customer = createMemo(
    () =>
      (customers().find((c) => c.id === props.customerId) ||
        ({} as CustomerKasbon)) as CustomerKasbon
  );

  const hasCustomer = createMemo(() =>
    customers().some((c) => c.id === props.customerId)
  );

  const [waTone, setWaTone] = createSignal<"ramah" | "wajar" | "tegas">(
    "ramah"
  );
  const [includeRekening, setIncludeRekening] = createSignal(true);
  const [showPayModal, setShowPayModal] = createSignal(false);
  const [payAmount, setPayAmount] = createSignal<number>(100000);
  const [payMethod, setPayMethod] = createSignal<"tunai" | "qris">("tunai");

  let waSectionRef: HTMLElement | undefined;

  const paidPercent = createMemo(() => {
    const c = customer();
    if (!c || !c.id) return 0;
    const total = c.totalInitialKasbon || 1;
    return Math.min(100, Math.round((c.paidCicilan / total) * 100));
  });

  const remainPercent = createMemo(() => Math.max(0, 100 - paidPercent()));

  const cicilanCount = createMemo(
    () =>
      customer()?.cicilanHistory?.filter(
        (entry: any) => entry.type === "cicilan"
      )?.length || 0
  );

  const formattedPhoneIntl = createMemo(() => {
    const raw = customer()?.phone || "";
    return raw.replace(/^0/, "+62 ");
  });

  const handleOpenCicilModal = (defaultAmount: number) => {
    setPayAmount(defaultAmount);
    setShowPayModal(true);
  };

  const handleConfirmPayment = (e: Event) => {
    e.preventDefault();
    const c = customer();
    if (!c || !c.id) return;
    const amt = Math.min(c.activeKasbon, Math.max(0, payAmount()));
    if (amt <= 0) return;
    payKasbon(c.id, amt, payMethod());
    setShowPayModal(false);
    showToast(
      `Pembayaran ${formatRupiah(amt)} dari ${c.name} berhasil dicatat!`
    );
  };

  const handleCopyMessage = () => {
    showToast("Pesan tagihan WhatsApp berhasil disalin!");
  };

  return (
    <div class="detail-kasbon-page">
      {/* Top Subheader Row */}
      <div class="detail-subnav-row">
        <Link to="/buku-kasbon" class="detail-back-link">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M19 12H5M5 12L12 19M5 12L12 5"
              stroke="#0f172a"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span>{t("nav.kasbon")}</span>
        </Link>

        <Show when={hasCustomer()}>
          <div class="detail-subnav-actions">
            <button
              type="button"
              class="detail-top-icon-btn icon-blue"
              title="Hubungi Telepon"
              onClick={() =>
                showToast(
                  `Menghubungi ${customer().name} (${customer().phone})`
                )
              }
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path
                  d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"
                  stroke="#2563eb"
                  stroke-width="2"
                />
              </svg>
            </button>

            <button
              type="button"
              class="detail-top-icon-btn icon-green"
              title="Tambah Catatan Kasbon"
              onClick={() => {
                setSelectedCustomerId(customer().id);
                navigate({ to: "/catat-kasbon" });
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path
                  d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
                  stroke="#0b6644"
                  stroke-width="2"
                />
                <path
                  d="M12 11v6M9 14h6"
                  stroke="#0b6644"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </svg>
            </button>
          </div>
        </Show>
      </div>

      <Show
        when={hasCustomer()}
        fallback={
          <div
            style={{
              "text-align": "center",
              padding: "60px 20px",
              background: "#ffffff",
              "border-radius": "16px",
              margin: "20px 0",
              border: "1px dashed #cbd5e1",
            }}
          >
            <h3
              style={{
                "font-size": "16px",
                "font-weight": "700",
                color: "#1e293b",
                "margin-bottom": "8px",
              }}
            >
              Data Pelanggan Tidak Ditemukan di Database
            </h3>
            <p
              style={{
                "font-size": "13px",
                color: "#64748b",
                "margin-bottom": "18px",
              }}
            >
              Pelanggan belum tercatat di database atau sedang dalam proses
              sinkronisasi.
            </p>
            <Link
              to="/buku-kasbon"
              style={{
                display: "inline-block",
                padding: "10px 20px",
                background: "#0b6644",
                color: "#ffffff",
                "border-radius": "10px",
                "text-decoration": "none",
                "font-weight": "600",
                "font-size": "13px",
              }}
            >
              Kembali ke Daftar Kasbon
            </Link>
          </div>
        }
      >
        {/* CARD 1: Customer Profile & Status Alert */}
        <PelangganHeaderCard customer={customer} />

        {/* CARD 2: SISA TAGIHAN KASBON Summary Card */}
        <PelangganSisaCard
          customer={customer}
          paidPercent={paidPercent}
          remainPercent={remainPercent}
        />

        {/* Quick Action Pill Buttons Row */}
        <div class="detail-quick-pills-row">
          <button
            type="button"
            class="dqp-btn-green"
            onClick={() => handleOpenCicilModal(100000)}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
              <circle
                cx="12"
                cy="12"
                r="9"
                stroke="currentColor"
                stroke-width="2.2"
              />
              <path
                d="M12 8v8M8 12h8"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
              />
            </svg>
            <span>{t("kasbon.payModalTitle")}</span>
          </button>

          <button
            type="button"
            class="dqp-btn-white"
            onClick={() =>
              waSectionRef?.scrollIntoView({
                behavior: "smooth",
                block: "start",
              })
            }
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
              <path
                d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
                stroke="#0b6644"
                stroke-width="2"
              />
              <line
                x1="8"
                y1="9"
                x2="16"
                y2="9"
                stroke="#0b6644"
                stroke-width="2"
                stroke-linecap="round"
              />
              <line
                x1="8"
                y1="13"
                x2="13"
                y2="13"
                stroke="#0b6644"
                stroke-width="2"
                stroke-linecap="round"
              />
            </svg>
            <span>Buat Tagihan WA</span>
          </button>
        </div>

        {/* CARD 3: Pesan Tagihan WhatsApp */}
        <PelangganWaReminder
          ref={(el) => (waSectionRef = el)}
          customer={customer}
          formattedPhoneIntl={formattedPhoneIntl}
          waTone={waTone}
          setWaTone={setWaTone}
          includeRekening={includeRekening}
          setIncludeRekening={setIncludeRekening}
          onCopyMessage={handleCopyMessage}
          onSendWa={() =>
            showToast(`Membuka WhatsApp ke ${customer().name}...`)
          }
        />

        {/* CARD 4: Rincian Belanjaan */}
        <PelangganRincianBelanja customer={customer} />

        {/* CARD 5: Riwayat Pembayaran Cicilan */}
        <PelangganCicilanHistory
          customer={customer}
          cicilanCount={cicilanCount}
        />

        {/* Bottom Sticky Action Bar */}
        <PelangganBottomBar
          customer={customer}
          onSendWa={() =>
            showToast(`Mengirim tagihan WA ke ${customer().name}...`)
          }
          onPayLunas={() => handleOpenCicilModal(customer().activeKasbon)}
        />
      </Show>

      {/* Modal Catat Cicilan / Bayar Lunas */}
      <PelangganPayModal
        show={showPayModal}
        onClose={() => setShowPayModal(false)}
        customer={customer}
        payAmount={payAmount}
        setPayAmount={setPayAmount}
        payMethod={payMethod}
        setPayMethod={setPayMethod}
        onConfirmPayment={handleConfirmPayment}
      />
    </div>
  );
}
