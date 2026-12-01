import { Accessor, Show } from "solid-js";
import { formatRupiah } from "../../store/kasbonStore";
import { PeriodStats } from "../../types/statistik";

interface StatistikTutupBukuModalProps {
  show: Accessor<boolean>;
  onClose: () => void;
  stats: Accessor<PeriodStats>;
  onConfirm: () => void;
}

export function StatistikTutupBukuModal(props: StatistikTutupBukuModalProps) {
  const currentStats = () => props.stats();

  return (
    <Show when={props.show()}>
      <div class="wb-modal-overlay" onClick={props.onClose}>
        <div class="wb-modal-sheet" onClick={(e) => e.stopPropagation()}>
          <div class="wb-modal-header">
            <h3>Tutup Buku Harian Warung</h3>
            <button
              type="button"
              class="wb-close-btn"
              onClick={props.onClose}
            >
              ✕
            </button>
          </div>
          <div class="wb-modal-body">
            <div class="kulak-info-banner">
              <span>Periode Rekap</span>
              <strong>Hari Ini • Rekap Harian</strong>
            </div>
            <div class="stat-tutup-summary">
              <div class="sts-row">
                <span>Kas Tunai &amp; QRIS Masuk</span>
                <strong>{formatRupiah(currentStats().kasMasuk)}</strong>
              </div>
              <div class="sts-row">
                <span>Pencatatan Kasbon Baru</span>
                <strong>{formatRupiah(currentStats().kasbonBaru)}</strong>
              </div>
              <div class="sts-row">
                <span>Pelunasan Kasbon Warga</span>
                <strong class="green">
                  +{formatRupiah(currentStats().kasbonLunas)}
                </strong>
              </div>
              <div class="sts-row total">
                <span>Estimasi Laba Bersih</span>
                <strong class="green">
                  {formatRupiah(currentStats().labaBersih)}
                </strong>
              </div>
            </div>
            <button
              type="button"
              class="wb-primary-submit"
              onClick={props.onConfirm}
            >
              Konfirmasi &amp; Simpan Rekap Harian
            </button>
          </div>
        </div>
      </div>
    </Show>
  );
}
