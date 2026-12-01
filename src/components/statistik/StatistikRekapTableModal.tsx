import { Accessor, For, Show } from "solid-js";
import { FlexRender } from "@tanstack/solid-table";
import { PeriodFilter } from "../../store/uiState";
import { PeriodStats } from "../../types/statistik";

interface StatistikRekapTableModalProps {
  show: Accessor<boolean>;
  onClose: () => void;
  stats: Accessor<PeriodStats>;
  table: any;
  isExporting: Accessor<boolean>;
  activePeriod: Accessor<PeriodFilter>;
  onExport: (period: PeriodFilter) => void;
}

export function StatistikRekapTableModal(props: StatistikRekapTableModalProps) {
  return (
    <Show when={props.show()}>
      <div class="wb-modal-overlay" onClick={props.onClose}>
        <div class="wb-modal-sheet" onClick={(e) => e.stopPropagation()}>
          <div class="wb-modal-header">
            <h3>Preview Tabel Rekap Excel ({props.stats().label})</h3>
            <button
              type="button"
              class="wb-close-btn"
              onClick={props.onClose}
            >
              ✕
            </button>
          </div>
          <div class="wb-modal-body">
            <div class="stat-rekap-table-wrap">
              <table class="stat-rekap-table">
                <thead>
                  <For each={props.table.getHeaderGroups()}>
                    {(headerGroup) => (
                      <tr>
                        <For each={headerGroup.headers}>
                          {(header) => (
                            <th onClick={header.column.getToggleSortingHandler()}>
                              <div class="srt-th-inner">
                                <FlexRender header={header} />
                                <span class="srt-sort-icon">
                                  {{
                                    asc: " ▲",
                                    desc: " ▼",
                                  }[header.column.getIsSorted() as string] ?? " ⇅"}
                                </span>
                              </div>
                            </th>
                          )}
                        </For>
                      </tr>
                    )}
                  </For>
                </thead>
                <tbody>
                  <For each={props.table.getRowModel().rows}>
                    {(row) => (
                      <tr>
                        <For each={row.getAllCells()}>
                          {(cell) => (
                            <td>
                              <FlexRender cell={cell} />
                            </td>
                          )}
                        </For>
                      </tr>
                    )}
                  </For>
                </tbody>
              </table>
            </div>
            <button
              type="button"
              class="wb-primary-submit"
              disabled={props.isExporting()}
              onClick={() => props.onExport(props.activePeriod())}
            >
              {props.isExporting()
                ? "Menyimpan File Excel..."
                : "Unduh File .XLSX Sekarang"}
            </button>
          </div>
        </div>
      </div>
    </Show>
  );
}
