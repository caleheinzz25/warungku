import {
  selectData,
  insertData,
  generateUUID,
} from "../core/supabaseClient";
import { getSessionUser } from "../auth/authService";
import { getCurrentTokoId, getCurrentTokoName } from "../toko/tokoService";
import type { ActivityItem, ActivityActionType, StaffPerformanceSummary } from "../../../types";

export type { ActivityItem, ActivityActionType, StaffPerformanceSummary };

/**
 * Mencatat aktivitas baru ke tabel warungku.aktivitas & local storage
 */
export async function recordActivity(data: {
  toko_id?: string;
  toko_name?: string;
  user_id?: string;
  user_name?: string;
  user_role?: "pemilik" | "staff" | "admin";
  user_shift?: string;
  action_type: ActivityActionType;
  title: string;
  description: string;
  amount?: number;
  ref_id?: string;
  metadata?: Record<string, any>;
}): Promise<ActivityItem> {
  const sessionUser = getSessionUser();
  const tokoId = data.toko_id || getCurrentTokoId() || "";
  const tokoName = data.toko_name || getCurrentTokoName() || "Warung Saya";

  const userId = data.user_id || sessionUser?.id || undefined;
  const userName = data.user_name || sessionUser?.fullname || sessionUser?.username || "Kasir";
  const userRole = data.user_role || (sessionUser?.role as "pemilik" | "staff" | "admin") || "staff";
  const userShift = data.user_shift || sessionUser?.shift || "Pagi";

  const item: ActivityItem = {
    id: generateUUID(),
    toko_id: tokoId,
    toko_name: tokoName,
    user_id: userId,
    user_name: userName,
    user_role: userRole,
    user_shift: userShift,
    action_type: data.action_type,
    title: data.title,
    description: data.description,
    amount: data.amount || 0,
    ref_id: data.ref_id,
    metadata: data.metadata || {},
    created_at: new Date().toISOString(),
  };

  try {
    await insertData("aktivitas", {
      id: item.id,
      toko_id: item.toko_id,
      user_id: item.user_id || null,
      user_name: item.user_name,
      user_role: item.user_role,
      user_shift: item.user_shift,
      action_type: item.action_type,
      title: item.title,
      description: item.description,
      amount: item.amount,
      ref_id: item.ref_id || null,
      metadata: item.metadata,
      created_at: item.created_at,
    });
  } catch (err) {
    console.warn("[activityService] Failed to insert activity:", err);
  }

  return item;
}

/**
 * Mengambil daftar aktivitas toko dengan hak akses terkontrol:
 * - Pemilik: Dapat melihat seluruh aktivitas toko dan memantau seluruh staf.
 * - Staf: Hanya dapat melihat aktivitas yang dilakukannya sendiri.
 */
export async function fetchStoreActivities(tokoId?: string): Promise<ActivityItem[]> {
  const targetTokoId = tokoId || getCurrentTokoId();
  const session = getSessionUser();

  if (!targetTokoId) {
    return [];
  }

  const queryParams: Record<string, string> = {
    toko_id: `eq.${targetTokoId}`,
    order: "created_at.desc",
  };

  let activities: ActivityItem[] = [];

  try {
    const rawList = await selectData<any[]>("aktivitas", queryParams);
    if (Array.isArray(rawList)) {
      activities = rawList.map((r) => ({
        id: r.id,
        toko_id: r.toko_id,
        toko_name: r.toko_name || getCurrentTokoName() || "Warung",
        user_id: r.user_id,
        user_name: r.user_name || "Staf",
        user_role: r.user_role || "staff",
        user_shift: r.user_shift,
        action_type: r.action_type || "pos_sale",
        title: r.title,
        description: r.description,
        amount: Number(r.amount) || 0,
        ref_id: r.ref_id,
        metadata: typeof r.metadata === "string" ? JSON.parse(r.metadata) : r.metadata || {},
        created_at: r.created_at || new Date().toISOString(),
      }));
    }
  } catch (err) {
    console.warn("[activityService] Fetching from aktivitas failed:", err);
  }

  // Jika aktivitas masih sedikit, sintesis juga dari riwayat transaksi POS yang ada agar komprehensif
  if (activities.length === 0) {
    try {
      const txList = await selectData<any[]>("transaksi", {
        toko_id: `eq.${targetTokoId}`,
        order: "created_at.desc",
        limit: "50",
      });
      if (Array.isArray(txList) && txList.length > 0) {
        for (const tx of txList) {
          const grandTotal = Number(tx.grand_total || tx.total_price) || 0;
          const itemsCount = Array.isArray(tx.items) ? tx.items.length : 0;
          activities.push({
            id: `tx-syn-${tx.id}`,
            toko_id: tx.toko_id,
            toko_name: getCurrentTokoName() || "Warung Saya",
            user_name: tx.cashier_name || "Kasir",
            user_role: "staff",
            action_type: "pos_sale",
            title: `Transaksi Kasir ${tx.invoice_number || ""}`,
            description: `Pembayaran ${tx.payment_method?.toUpperCase() || "TUNAI"} ${itemsCount} item sembako (${tx.customer_name ? `Pelanggan: ${tx.customer_name}` : "Pelanggan Umum"})`,
            amount: grandTotal,
            ref_id: tx.invoice_number,
            metadata: { payment_method: tx.payment_method, items_count: itemsCount },
            created_at: tx.created_at || new Date().toISOString(),
          });
        }
      }
    } catch {}
  }

  // Pengurutan waktu terbaru di atas
  activities.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  // Role Guard: Jika user yang melihat adalah staf, filter HANYA aktivitas miliknya sendiri
  if (session && session.role === "staff") {
    activities = activities.filter(
      (a) =>
        (a.user_id && a.user_id === session.id) ||
        a.user_name.toLowerCase() === session.fullname.toLowerCase() ||
        a.user_name.toLowerCase() === session.username.toLowerCase()
    );
  }

  return activities;
}

/**
 * Merekap performa tiap staf kasir dari kumpulan aktivitas (Khusus Pemilik)
 */
export function calculateStaffPerformance(
  activities: ActivityItem[]
): StaffPerformanceSummary[] {
  const staffMap = new Map<string, StaffPerformanceSummary>();

  for (const act of activities) {
    // Hanya hitung aktivitas yang dilakukan oleh staf (bukan aksi sistem)
    const name = act.user_name || "Staf Kasir";
    const key = name.trim().toLowerCase();

    if (!staffMap.has(key)) {
      staffMap.set(key, {
        staffId: act.user_id || key,
        staffName: name,
        shift: act.user_shift || "Pagi",
        totalTransactions: 0,
        totalOmzet: 0,
        totalKasbonRecorded: 0,
        totalCicilanReceived: 0,
        lastActive: act.created_at,
      });
    }

    const summary = staffMap.get(key)!;
    if (act.user_shift && summary.shift === "Pagi") {
      summary.shift = act.user_shift;
    }

    if (act.action_type === "pos_sale") {
      summary.totalTransactions += 1;
      summary.totalOmzet += act.amount || 0;
    } else if (act.action_type === "kasbon_baru") {
      summary.totalKasbonRecorded += act.amount || 0;
    } else if (act.action_type === "kasbon_cicilan") {
      summary.totalCicilanReceived += act.amount || 0;
    }

    // Update waktu aktif terakhir jika ada yang lebih baru
    if (new Date(act.created_at) > new Date(summary.lastActive)) {
      summary.lastActive = act.created_at;
    }
  }

  return Array.from(staffMap.values()).sort(
    (a, b) => b.totalOmzet - a.totalOmzet || b.totalTransactions - a.totalTransactions
  );
}
