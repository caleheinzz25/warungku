import { Accessor, Show } from "solid-js";
import { useI18n } from "../../i18n";
import {
  kasirManualName as manualName,
  setKasirManualName as setManualName,
  kasirManualPrice as manualPrice,
  setKasirManualPrice as setManualPrice,
  kasirManualUnit as manualUnit,
  setKasirManualUnit as setManualUnit,
} from "../../store/uiState";

interface KasirManualItemFormProps {
  showForm: Accessor<boolean>;
  onToggleForm: () => void;
  onSubmit: (e: Event) => void;
}

export function KasirManualItemForm(props: KasirManualItemFormProps) {
  const { t } = useI18n();
  return (
    <>
      <button
        type="button"
        class="manual-item-btn"
        onClick={props.onToggleForm}
      >
        <span>{props.showForm() ? t("kasir.closeManualBtn") : t("kasir.addManualBtn")}</span>
      </button>

      <Show when={props.showForm()}>
        <form class="manual-item-form" onSubmit={props.onSubmit}>
          <div class="manual-form-grid">
            <input
              type="text"
              placeholder="Nama barang (cth: Sabun Colek)"
              value={manualName()}
              onInput={(e) => setManualName(e.currentTarget.value)}
              required
            />
            <input
              type="text"
              placeholder="Harga (Rp)"
              value={manualPrice()}
              onInput={(e) => setManualPrice(e.currentTarget.value)}
              required
            />
            <select
              value={manualUnit()}
              onChange={(e) => setManualUnit(e.currentTarget.value)}
            >
              <option value="pcs">pcs</option>
              <option value="kg">kg</option>
              <option value="liter">liter</option>
              <option value="bungkus">bungkus</option>
              <option value="butir">butir</option>
              <option value="ikat">ikat</option>
              <option value="pack">pack</option>
            </select>
          </div>
          <button type="submit" class="manual-submit-btn">
            + Tambahkan ke Nota
          </button>
        </form>
      </Show>
    </>
  );
}
