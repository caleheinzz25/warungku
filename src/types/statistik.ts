export interface PeriodStats {
  label: string;
  omzet: number;
  omzetGrowthPct: string;
  omzetDiffLabel: string;
  labaBersih: number;
  marginAvg: string;
  kasMasuk: number;
  kasMasukPct: string;
  kasbonBaru: number;
  kasbonBaruTx: number;
  kasbonLunas: number;
  kasbonLunasWarga: number;
  rasioSehat: string;
  tunaiPct: number;
  tunaiLabel: string;
  qrisPct: number;
  qrisLabel: string;
  kasbonPct: number;
  kasbonLabel: string;
}

export interface DayTrend {
  day: string;
  fullDay: string;
  tunaiHeight: number;
  kasbonHeight: number;
  totalAmount: number;
  tunaiAmount: number;
  kasbonAmount: number;
  isPeak?: boolean;
}

export interface TopProductItem {
  id: string;
  name: string;
  soldText: string;
  omzetText: string;
  profit: number;
  marginPct: number;
  thumbType: "minyakita" | "beras" | "telur" | "gas" | "indomie";
}
