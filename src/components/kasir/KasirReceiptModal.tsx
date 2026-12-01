import { Accessor, For, Show } from "solid-js";
import { useNavigate } from "@tanstack/solid-router";
import { formatRupiah, KasirSaleTransaction } from "../../store/kasbonStore";
import { setKasirLastReceipt as setLastReceipt } from "../../store/uiState";

interface KasirReceiptModalProps {
  receipt: Accessor<KasirSaleTransaction | null>;
  currentTokoName: Accessor<string>;
  cashierName: Accessor<string>;
  isPrinting: Accessor<boolean>;
  onPrintReceipt: (receipt: KasirSaleTransaction) => void;
  onOpenPrinterModal: () => void;
  onResetNewOrder: () => void;
}

export function KasirReceiptModal(props: KasirReceiptModalProps) {
  const navigate = useNavigate();

  return (
    <Show when={props.receipt()}>
      {(receipt) => (
        <div class="wb-modal-backdrop" onClick={() => setLastReceipt(null)}>
          <div class="wb-modal-card" onClick={(e) => e.stopPropagation()}>
            <div class="wb-modal-header">
              <h3>Struk Transaksi {receipt().invoiceNo}</h3>
              <button
                type="button"
                class="modal-close-btn"
                onClick={() => setLastReceipt(null)}
              >
                ✕
              </button>
            </div>

            <div class="thermal-paper-box">
              <div class="thermal-paper-header">
                <h4>{props.currentTokoName() || "Warung Saya"}</h4>
                <p>Struk Transaksi Kasir</p>
              </div>
              <div class="thermal-divider" />
              <div class="thermal-meta-row">
                <span>Nota: {receipt().invoiceNo}</span>
                <span>{receipt().time}</span>
              </div>
              <div class="thermal-meta-row">
                <span>Kasir: {props.cashierName()}</span>
                <span>Plg: {receipt().customerName}</span>
              </div>
              <div class="thermal-divider" />
              <For each={receipt().items}>
                {(item) => (
                  <div class="thermal-item-row">
                    <div class="thermal-item-name">{item.name}</div>
                    <div class="thermal-item-calc">
                      <span>
                        {item.qty} {item.unit || "pcs"} x {formatRupiah(item.unitPrice)}
                      </span>
                      <span>{formatRupiah(item.unitPrice * item.qty)}</span>
                    </div>
                  </div>
                )}
              </For>
              <div class="thermal-divider" />
              <div class="thermal-meta-row">
                <span>Subtotal</span>
                <span>{formatRupiah(receipt().totalBelanja)}</span>
              </div>
              <div class="thermal-total-row">
                <span>TOTAL BAYAR</span>
                <span>{formatRupiah(receipt().totalBelanja)}</span>
              </div>
              <div class="thermal-meta-row">
                <span>Metode</span>
                <span>{receipt().method.toUpperCase()}</span>
              </div>
              <div class="thermal-meta-row">
                <span>Dibayar</span>
                <span>{formatRupiah(receipt().cashReceived)}</span>
              </div>
              <div class="thermal-meta-row" style="font-weight: 700; color: #0b6644;">
                <span>Kembalian</span>
                <span>{formatRupiah(receipt().changeAmount)}</span>
              </div>
              <div class="thermal-divider" />
              <div class="thermal-footer-note">
                Terima kasih atas kunjungan Anda!<br />
                ** Warungku POS **
              </div>
            </div>

            {/* Printable element for system print / USB thermal printers */}
            <div id="printable-thermal-receipt">
              <div style="text-align: center; font-weight: bold; font-size: 13px;">
                {props.currentTokoName() || "Warung Saya"}
              </div>
              <div style="text-align: center; font-size: 10px; margin-bottom: 4px;">
                Struk Pembelian
              </div>
              <div style="border-top: 1px dashed #000; margin: 4px 0;"></div>
              <div style="display: flex; justify-content: space-between; font-size: 10px;">
                <span>NO: {receipt().invoiceNo}</span>
                <span>{receipt().time}</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 10px;">
                <span>KASIR: {props.cashierName()}</span>
                <span>PLG: {receipt().customerName}</span>
              </div>
              <div style="border-top: 1px dashed #000; margin: 4px 0;"></div>
              <For each={receipt().items}>
                {(item) => (
                  <div style="margin-bottom: 3px;">
                    <div>{item.name}</div>
                    <div style="display: flex; justify-content: space-between;">
                      <span>{item.qty} x {formatRupiah(item.unitPrice)}</span>
                      <span>{formatRupiah(item.unitPrice * item.qty)}</span>
                    </div>
                  </div>
                )}
              </For>
              <div style="border-top: 1px dashed #000; margin: 4px 0;"></div>
              <div style="display: flex; justify-content: space-between; font-weight: bold;">
                <span>TOTAL:</span>
                <span>{formatRupiah(receipt().totalBelanja)}</span>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span>BAYAR ({receipt().method.toUpperCase()}):</span>
                <span>{formatRupiah(receipt().cashReceived)}</span>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span>KEMBALI:</span>
                <span>{formatRupiah(receipt().changeAmount)}</span>
              </div>
              <div style="border-top: 1px dashed #000; margin: 4px 0;"></div>
              <div style="text-align: center; font-size: 10px; margin-top: 6px;">
                Terima kasih!<br />** Warungku POS **
              </div>
            </div>

            <div class="wb-modal-footer" style="flex-direction: column; gap: 8px;">
              <div style="display: flex; gap: 8px; width: 100%;">
                <button
                  type="button"
                  class="simpan-kasbon-btn"
                  style="flex: 2; display: flex; align-items: center; justify-content: center; gap: 8px; background: #0b6644;"
                  disabled={props.isPrinting()}
                  onClick={() => props.onPrintReceipt(receipt())}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <polyline points="6 9 6 2 18 2 18 9" stroke="currentColor" stroke-width="2" />
                    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" stroke="currentColor" stroke-width="2" />
                    <rect x="6" y="14" width="12" height="8" stroke="currentColor" stroke-width="2" />
                  </svg>
                  <span>{props.isPrinting() ? "Mencetak..." : "Cetak Struk Thermal"}</span>
                </button>
                <button
                  type="button"
                  class="btn-secondary-sm"
                  style="flex: 1;"
                  onClick={props.onOpenPrinterModal}
                  title="Pengaturan Printer Thermal"
                >
                  Pengaturan Printer
                </button>
              </div>
              <div style="display: flex; gap: 8px; width: 100%;">
                <button
                  type="button"
                  class="btn-secondary-sm"
                  style="flex: 1;"
                  onClick={() => {
                    setLastReceipt(null);
                    navigate({ to: "/buku-kasbon" });
                  }}
                >
                  Lihat Kasbon
                </button>
                <button
                  type="button"
                  class="btn-secondary-sm"
                  style="flex: 1; font-weight: 700; color: #0b6644; border-color: #0b6644;"
                  onClick={props.onResetNewOrder}
                >
                  + Transaksi Baru
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Show>
  );
}
