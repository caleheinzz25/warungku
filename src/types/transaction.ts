import type { SembakoItem } from "./product";

export type PaymentMethod = "tunai" | "qris" | "kasbon";

export interface KasirSaleTransaction {
  id: string;
  invoiceNo: string;
  time: string;
  customerName: string;
  method: PaymentMethod;
  items: SembakoItem[];
  totalBelanja: number;
  cashReceived: number;
  changeAmount: number;
  createdAt?: string;
}
