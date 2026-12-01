import { createMemo, createSignal, For, Show, onMount } from "solid-js";
import { useNavigate } from "@tanstack/solid-router";
import {
  CustomerKasbon,
  formatRupiah,
  useKasbonStore,
} from "../store/kasbonStore";
import {
  bukuKasbonSearchQuery as searchQuery,
  bukuKasbonActiveFilter as activeFilter,
  bukuKasbonSortByUrgent as sortByUrgent,
  bukuKasbonShowAllCards as showAllCards,
} from "../store/uiState";
import {
  BukuKasbonHeroBanner,
  BukuKasbonStatsRow,
  BukuKasbonActions,
  BukuKasbonFilterBar,
  BukuKasbonCustomerCard,
  BukuKasbonPayModal,
  BukuKasbonTipsCard,
} from "./buku-kasbon";

export default function BukuKasbonPage() {
  const navigate = useNavigate();
  const {
    customers,
    setSelectedCustomerId,
    activeCount,
    overdueCount,
    mendekatiCount,
    totalPiutang,
    payKasbon,
    showToast,
    syncWarungStoreWithDb,
  } = useKasbonStore();

  onMount(() => {
    syncWarungStoreWithDb();
  });

  const [payingCustomer, setPayingCustomer] =
    createSignal<CustomerKasbon | null>(null);
  const [payAmountInput, setPayAmountInput] = createSignal<number>(100000);

  const filteredCustomers = createMemo(() => {
    const q = searchQuery().trim().toLowerCase();
    const list = customers().filter((c) => {
      if (c.activeKasbon <= 0) return false;
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.itemsSummary.toLowerCase().includes(q);
      if (!matchesSearch) return false;

      if (activeFilter() === "lewat") return c.dueStatus === "lewat";
      if (activeFilter() === "mendekati") return c.dueStatus === "mendekati";
      return true;
    });

    if (!sortByUrgent()) {
      return [...list].sort((a, b) => b.activeKasbon - a.activeKasbon);
    }
    return list;
  });

  const displayedCustomers = createMemo(() => {
    const list = filteredCustomers();
    if (showAllCards() || searchQuery().trim() !== "" || activeFilter() !== "semua") {
      return list;
    }
    return list.slice(0, 4);
  });

  const tempoMingguIni = createMemo(() =>
    customers()
      .filter(
        (c) =>
          (c.dueStatus === "mendekati" || c.dueStatus === "lewat") &&
          c.activeKasbon > 0
      )
      .reduce((sum, c) => sum + c.activeKasbon, 0)
  );

  const handleOpenPayModal = (cust: CustomerKasbon) => {
    setPayingCustomer(cust);
    setPayAmountInput(cust.activeKasbon);
  };

  const handleConfirmPay = (e: Event) => {
    e.preventDefault();
    const cust = payingCustomer();
    if (!cust) return;
    const amt = Math.min(cust.activeKasbon, Math.max(0, payAmountInput()));
    if (amt <= 0) return;
    payKasbon(cust.id, amt);
    setPayingCustomer(null);
    showToast(
      `Terima bayar dari ${cust.name} sebesar ${formatRupiah(amt)} berhasil dicatat!`
    );
  };

  return (
    <div class="kasbon-warga-page">
      {/* Top Banner: Buku Kasbon Warga */}
      <BukuKasbonHeroBanner />

      {/* Horizontal Summary Cards Row */}
      <BukuKasbonStatsRow
        activeCount={activeCount}
        totalPiutang={totalPiutang}
        tempoMingguIni={tempoMingguIni}
      />

      {/* Action CTA Button */}
      <BukuKasbonActions
        onCatatBaru={() => navigate({ to: "/catat-kasbon" })}
      />

      {/* Filter and Search Bar */}
      <BukuKasbonFilterBar
        activeCount={activeCount}
        overdueCount={overdueCount}
        mendekatiCount={mendekatiCount}
        displayedCount={() => displayedCustomers().length}
      />

      {/* Customer Kasbon Cards List */}
      <div class="warga-cards-list">
        <For each={displayedCustomers()}>
          {(cust) => (
            <BukuKasbonCustomerCard
              customer={cust}
              onCardClick={() => {
                setSelectedCustomerId(cust.id);
                navigate({
                  to: "/buku-kasbon/$customerId",
                  params: { customerId: cust.id },
                });
              }}
              onTagihWa={() => {
                setSelectedCustomerId(cust.id);
                navigate({
                  to: "/buku-kasbon/$customerId",
                  params: { customerId: cust.id },
                });
              }}
              onOpenPayModal={() => handleOpenPayModal(cust)}
            />
          )}
        </For>

        <Show when={displayedCustomers().length === 0}>
          <div
            class="produk-empty-card"
            style={{
              padding: "48px 20px",
              "border-radius": "16px",
              margin: "16px 0",
            }}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                "border-radius": "50%",
                background: "#ecfdf5",
                display: "flex",
                "align-items": "center",
                "justify-content": "center",
                margin: "0 auto 12px",
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"
                  stroke="#0b6644"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </svg>
            </div>
            <h4
              style={{
                "font-size": "15px",
                "font-weight": "700",
                "margin-bottom": "6px",
              }}
            >
              Belum Ada Data Kasbon di Database
            </h4>
            <p
              style={{
                "font-size": "13px",
                color: "#64748b",
                "margin-bottom": "16px",
              }}
            >
              Data pelanggan dan kasbon akan muncul di sini secara otomatis.
            </p>
            <button
              type="button"
              class="wkc-btn-bayar"
              style={{ margin: "0 auto", padding: "10px 20px" }}
              onClick={() => navigate({ to: "/catat-kasbon" })}
            >
              + Catat Kasbon Pertama
            </button>
          </div>
        </Show>
      </div>

      {/* Tips Silaturahmi Warung Card */}
      <BukuKasbonTipsCard />

      {/* Modal Terima Bayar / Cicilan */}
      <BukuKasbonPayModal
        customer={payingCustomer}
        payAmountInput={payAmountInput}
        setPayAmountInput={setPayAmountInput}
        onClose={() => setPayingCustomer(null)}
        onConfirm={handleConfirmPay}
      />
    </div>
  );
}
