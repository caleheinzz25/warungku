export type ActivityActionType =
  | "pos_sale"
  | "kasbon_baru"
  | "kasbon_cicilan"
  | "stok_tambah"
  | "stok_update"
  | "staff_add"
  | "staff_reassign"
  | "toko_create"
  | "login";

export interface ActivityItem {
  id: string;
  toko_id: string;
  toko_name?: string;
  user_id?: string;
  user_name: string;
  user_role: "pemilik" | "staff" | "admin";
  user_shift?: string;
  action_type: ActivityActionType;
  title: string;
  description: string;
  amount?: number;
  ref_id?: string;
  metadata?: Record<string, any>;
  created_at: string;
}

export interface StaffPerformanceSummary {
  staffId: string;
  staffName: string;
  shift: string;
  totalTransactions: number;
  totalOmzet: number;
  totalKasbonRecorded: number;
  totalCicilanReceived: number;
  lastActive: string;
}
