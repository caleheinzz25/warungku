interface StatistikBottomActionsProps {
  onOpenTutupBuku: () => void;
  onExportExcel: () => void;
}

export function StatistikBottomActions(props: StatistikBottomActionsProps) {
  return (
    <section class="stat-bottom-actions">
      <button
        type="button"
        class="stat-btn-tutup-buku"
        onClick={props.onOpenTutupBuku}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <rect x="4" y="11" width="16" height="10" rx="2" stroke="currentColor" stroke-width="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          <circle cx="12" cy="16" r="1.5" fill="currentColor" />
        </svg>
        <span>
          Tutup Buku
          <br />
          Harian
        </span>
      </button>

      <button
        type="button"
        class="stat-btn-cetak-excel"
        onClick={props.onExportExcel}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="3" width="18" height="18" rx="2" stroke="#ffffff" stroke-width="2" />
          <path d="M3 9h18M9 21V9" stroke="#ffffff" stroke-width="2" stroke-linecap="round" />
        </svg>
        <span>
          Cetak Rekap
          <br />
          Excel
        </span>
      </button>
    </section>
  );
}
