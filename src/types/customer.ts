import type { SembakoItem } from "./product";

export interface CicilanHistoryEntry {
  id: string;
  type: "cicilan" | "awal";
  amount: number;
  methodLabel: string;
  methodBadgeType: "tunai" | "qris" | "awal";
  subtitle: string;
  dateTime: string;
  rightMeta: string;
  rightMetaDanger?: boolean;
}

export interface KasbonTransaction {
  id: string;
  date: string;
  dueDate: string;
  dueDateLabel: string;
  items: SembakoItem[];
  totalBelanja: number;
  dpAmount: number;
  sisaKasbon: number;
  note: string;
  sendWa: boolean;
}

export interface CustomerKasbon {
  id: string;
  initials: string;
  name: string;
  displayName?: string;
  isLangganan: boolean;
  rtBlok: string;
  addressLabel?: string;
  phone: string;
  activeKasbon: number;
  totalInitialKasbon: number;
  paidCicilan: number;
  lastCicilLabel: string;
  dueDate: string;
  dueLimitDate: string;
  dueStatus: "lewat" | "mendekati" | "aman" | "lunas";
  dueBadgeText: string;
  dueBadgeType: "danger" | "amber" | "neutral" | "mint";
  borderAccent: "danger" | "amber" | "slate" | "emerald";
  txCode: string;
  txCreatedDateTime: string;
  txCashierName: string;
  txDateLabel: string;
  txRightLabel: string;
  txRightColor: "green" | "amber" | "dark";
  txIconType: "bag" | "receipt" | "truck";
  itemsSummary: string;
  rincianItems: SembakoItem[];
  cicilanHistory: CicilanHistoryEntry[];
  amountLabel: "Total Kasbon" | "Sisa Tagihan";
  amountColor: "danger" | "amber" | "dark";
  amountStacked?: boolean;
  lastUpdated: string;
  avatarBg: string;
  avatarText: string;
  note?: string;
  transactions: KasbonTransaction[];
}
