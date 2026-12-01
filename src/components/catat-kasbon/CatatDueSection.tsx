import { Show } from "solid-js";
import {
  catatKasbonDueOption as dueOption,
  setCatatKasbonDueOption as setDueOption,
  catatKasbonCustomDueDate as customDueDate,
  setCatatKasbonCustomDueDate as setCustomDueDate,
  catatKasbonNote as note,
  setCatatKasbonNote as setNote,
} from "../../store/uiState";

export function CatatDueSection() {
  return (
    <section class="wb-card">
      <div class="wb-card-header">
        <div class="wb-card-title-group">
          <div class="section-icon section-icon-blue">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="4" width="18" height="18" rx="2" stroke="#0369a1" stroke-width="2" />
              <line x1="16" y1="2" x2="16" y2="6" stroke="#0369a1" stroke-width="2" stroke-linecap="round" />
              <line x1="8" y1="2" x2="8" y2="6" stroke="#0369a1" stroke-width="2" stroke-linecap="round" />
              <line x1="3" y1="10" x2="21" y2="10" stroke="#0369a1" stroke-width="2" />
            </svg>
          </div>
          <h2>Janji Bayar (Jatuh Tempo)</h2>
        </div>
      </div>

      <div class="due-options-grid">
        <button
          type="button"
          class={`due-option-card ${dueOption() === "3hari" ? "selected" : ""}`}
          onClick={() => setDueOption("3hari")}
        >
          <div>
            <div class="due-opt-title">
              3 Hari <strong>Lagi</strong>
            </div>
            <div class="due-opt-sub">
              17 Okt {dueOption() === "3hari" ? "(Terpilih)" : ""}
            </div>
          </div>
          <Show when={dueOption() === "3hari"}>
            <span class="due-check">✓</span>
          </Show>
        </button>

        <button
          type="button"
          class={`due-option-card ${dueOption() === "1minggu" ? "selected" : ""}`}
          onClick={() => setDueOption("1minggu")}
        >
          <div>
            <div class="due-opt-title">
              <strong>1 Minggu</strong>
            </div>
            <div class="due-opt-sub">
              21 Okt {dueOption() === "1minggu" ? "(Terpilih)" : ""}
            </div>
          </div>
          <Show when={dueOption() === "1minggu"}>
            <span class="due-check">✓</span>
          </Show>
        </button>

        <button
          type="button"
          class={`due-option-card ${dueOption() === "gajian" ? "selected" : ""}`}
          onClick={() => setDueOption("gajian")}
        >
          <div>
            <div class="due-opt-title">Pas Gajian</div>
            <div class="due-opt-sub">
              25 Okt {dueOption() === "gajian" ? "(Terpilih)" : ""}
            </div>
          </div>
          <Show when={dueOption() === "gajian"}>
            <span class="due-check">✓</span>
          </Show>
        </button>

        <button
          type="button"
          class={`due-option-card due-option-custom ${dueOption() === "custom" ? "selected" : ""}`}
          onClick={() => setDueOption("custom")}
        >
          <div class="due-custom-inner">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" stroke-width="2" />
              <line x1="3" y1="10" x2="21" y2="10" stroke="currentColor" stroke-width="2" />
            </svg>
            <span>Pilih Tanggal</span>
          </div>
        </button>
      </div>

      <Show when={dueOption() === "custom"}>
        <div class="custom-date-picker-row">
          <input
            type="text"
            value={customDueDate()}
            onInput={(e) => setCustomDueDate(e.currentTarget.value)}
            placeholder="Contoh: 30 Okt"
          />
        </div>
      </Show>

      <div class="note-field-group">
        <label class="note-label">Catatan Tambahan / Janji Pembeli:</label>
        <textarea
          class="note-textarea"
          rows={2}
          value={note()}
          onInput={(e) => setNote(e.currentTarget.value)}
        />
      </div>
    </section>
  );
}
