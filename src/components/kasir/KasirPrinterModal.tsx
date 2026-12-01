import { Accessor, For, Show } from "solid-js";
import { BtDevice } from "../../services/printer";

interface KasirPrinterModalProps {
  show: Accessor<boolean>;
  onClose: () => void;
  printerConnected: Accessor<string | null>;
  scannedPrinters: Accessor<BtDevice[]>;
  isScanning: Accessor<boolean>;
  connectingId: Accessor<string | null>;
  onScanPrinters: () => void;
  onConnectPrinter: (dev: BtDevice) => void;
  onDisconnectPrinter: () => void;
}

export function KasirPrinterModal(props: KasirPrinterModalProps) {
  return (
    <Show when={props.show()}>
      <div class="wb-modal-backdrop" onClick={props.onClose}>
        <div
          class="wb-modal-card"
          style="max-width: 440px;"
          onClick={(e) => e.stopPropagation()}
        >
          <div class="wb-modal-header">
            <h3>Pengaturan Printer Thermal</h3>
            <button
              type="button"
              class="modal-close-btn"
              onClick={props.onClose}
            >
              ✕
            </button>
          </div>

          <div class="printer-status-bar">
            <div>
              <span style="color: #64748b; font-size: 11px;">Status Koneksi:</span>
              <div class="printer-status-active">
                <Show
                  when={props.printerConnected()}
                  fallback={<span style="color: #64748b;">Belum ada printer Bluetooth terhubung</span>}
                >
                  <span>{props.printerConnected()}</span>
                </Show>
              </div>
            </div>
            <Show when={props.printerConnected()}>
              <button
                type="button"
                class="btn-printer-disconnect"
                onClick={props.onDisconnectPrinter}
              >
                Putus
              </button>
            </Show>
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 14px;">
            <strong style="font-size: 13px; color: #1e293b;">
              Perangkat Bluetooth Sekitar
            </strong>
            <button
              type="button"
              class="btn-printer-connect"
              style="padding: 5px 10px; font-size: 11px;"
              disabled={props.isScanning()}
              onClick={props.onScanPrinters}
            >
              {props.isScanning() ? "Mencari..." : "Pindai / Scan"}
            </button>
          </div>

          <div class="printer-device-list">
            <Show
              when={props.scannedPrinters().length > 0}
              fallback={
                <div style="text-align: center; padding: 20px 10px; color: #64748b; font-size: 12px;">
                  {props.isScanning()
                    ? "Sedang memindai printer Bluetooth di sekitar..."
                    : "Belum ada printer terdeteksi. Tekan tombol 'Pindai / Scan' di atas."}
                </div>
              }
            >
              <For each={props.scannedPrinters()}>
                {(dev) => {
                  const isCurrent = () =>
                    props.printerConnected() === dev.name || props.printerConnected() === dev.id;
                  return (
                    <div class={`printer-device-card ${isCurrent() ? "connected" : ""}`}>
                      <div class="printer-device-info">
                        <div class="printer-device-icon">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                            <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" stroke="currentColor" stroke-width="2"/>
                            <rect x="6" y="14" width="12" height="8" stroke="currentColor" stroke-width="2"/>
                          </svg>
                        </div>
                        <div>
                          <div class="printer-device-name">{dev.name || "Thermal Printer"}</div>
                          <div class="printer-device-id">{dev.id}</div>
                        </div>
                      </div>
                      <Show
                        when={isCurrent()}
                        fallback={
                          <button
                            type="button"
                            class="btn-printer-connect"
                            disabled={props.connectingId() === dev.id}
                            onClick={() => props.onConnectPrinter(dev)}
                          >
                            {props.connectingId() === dev.id ? "Menyambung..." : "Hubungkan"}
                          </button>
                        }
                      >
                        <span style="color: #059669; font-weight: 700; font-size: 12px;">
                          Aktif ✓
                        </span>
                      </Show>
                    </div>
                  );
                }}
              </For>
            </Show>
          </div>

          <div class="printer-help-text">
            <strong>Password / PIN Bluetooth:</strong>
            <ul style="margin: 4px 0 0 16px; padding: 0;">
              <li>Printer seperti <strong>RPP02</strong> sudah berstatus <em>Paired &amp; Trusted</em> di sistem Anda, sehingga <strong>bisa langsung terhubung tanpa perlu memasukkan PIN berulang kali</strong>.</li>
              <li>Jika menyandingkan (pairing) printer baru yang meminta PIN, PIN standar pabrik umumnya adalah <strong>0000</strong> atau <strong>1234</strong>.</li>
              <li>Mendukung printer thermal 58mm &amp; 80mm standar ESC/POS (Xprinter, EPPOS, Panda, Goojprt, Peripage, MTP-II, Rongta).</li>
            </ul>
          </div>

          <div class="wb-modal-footer" style="margin-top: 14px;">
            <button
              type="button"
              class="simpan-kasbon-btn"
              style="width: 100%;"
              onClick={props.onClose}
            >
              Selesai
            </button>
          </div>
        </div>
      </div>
    </Show>
  );
}
