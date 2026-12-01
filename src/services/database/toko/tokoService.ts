import { isOwnerAccess } from "../../../types";
import {
	selectData,
	insertData,
	generateUUID,
} from "../core/supabaseClient";
import { getSessionUser } from "../auth/authService";

export interface TokoItem {
	id: string;
	name: string;
	address?: string;
	phone?: string;
	pemilik_id?: string;
	created_at?: string;
	updated_at?: string;
}

/** Get currently active toko ID from session */
export function getCurrentTokoId(): string | null {
	try {
		const user = getSessionUser();
		return user?.toko_id || null;
	} catch {
		return null;
	}
}

/** Get currently active toko name from session */
export function getCurrentTokoName(): string | null {
	try {
		const user = getSessionUser();
		return user?.toko_name || null;
	} catch {
		return null;
	}
}

/** Switch active store: update session + dispatch event so all pages refresh */
export function switchToko(tokoId: string, tokoName: string) {
	const user = getSessionUser();
	if (!user) return;

	const updated = { ...user, toko_id: tokoId, toko_name: tokoName };
	try {
		localStorage.setItem("warungku_session", JSON.stringify(updated));
		localStorage.setItem("retailhub_session", JSON.stringify(updated));
		window.dispatchEvent(
			new CustomEvent("warungku-toko-changed", {
				detail: { toko_id: tokoId, toko_name: tokoName },
			}),
		);
	} catch (err) {
		console.warn("Failed to switch toko:", err);
	}
}

/** Fetch stores (pemilik sees their owned stores, staff sees their assigned store) */
export async function getAllToko(): Promise<any[]> {
	try {
		const user = getSessionUser();
		const query: Record<string, string> = { order: "name.asc" };
		if (user) {
			const role = user.role?.toLowerCase();
			if (isOwnerAccess(role)) {
				query.pemilik_id = `eq.${user.id}`;
			} else if (role === "staff" && user.toko_id) {
				query.id = `eq.${user.toko_id}`;
			}
		}
		const res = await selectData<any[]>("toko", query);
		if (Array.isArray(res) && res.length > 0) return res;
		if (user?.toko_id) {
			return [{ id: user.toko_id, name: user.toko_name || "Warung Saya" }];
		}
		return [];
	} catch (err) {
		console.warn("[getAllToko] Failed to fetch stores:", err);
		return [];
	}
}

export const MAX_STORES_PER_OWNER = 3;

/**
 * Pemilik membuat cabang/toko baru (Maksimal 3 Toko)
 */
export async function createTokoForOwner(
	pemilikId: string,
	name: string,
	address?: string,
	phone?: string,
): Promise<{ success: boolean; toko?: TokoItem; message?: string }> {
	try {
		// Cek apakah user adalah admin (tanpa batasan jumlah warung)
		const sessionUser = getSessionUser();
		let isUnlimitedAdmin =
			sessionUser?.id === pemilikId && sessionUser?.role?.toLowerCase() === "admin";
		if (!isUnlimitedAdmin) {
			const userRows = await selectData<any[]>("users", { id: `eq.${pemilikId}` });
			if (Array.isArray(userRows) && userRows[0]?.role?.toLowerCase() === "admin") {
				isUnlimitedAdmin = true;
			}
		}

		// Validasi batas maksimal 3 toko untuk pemilik biasa
		if (!isUnlimitedAdmin) {
			const existingStores = await fetchOwnerStores(pemilikId);
			if (existingStores && existingStores.length >= MAX_STORES_PER_OWNER) {
				return {
					success: false,
					message: `Batas maksimal toko tercapai (${MAX_STORES_PER_OWNER} toko). Setiap akun pemilik dibatasi maksimal 3 toko.`,
				};
			}
		}

		const tokoId = generateUUID();
		const newToko: TokoItem = {
			id: tokoId,
			name: name.trim(),
			address: address?.trim() || "-",
			phone: phone?.trim() || "-",
			pemilik_id: pemilikId,
		};
		await insertData("toko", newToko);

		// Perbarui session user jika belum memiliki toko_id aktif
		const user = getSessionUser();
		if (user && user.id === pemilikId) {
			if (!user.toko_id) {
				const updated = { ...user, toko_id: tokoId, toko_name: newToko.name };
				localStorage.setItem("warungku_session", JSON.stringify(updated));
				window.dispatchEvent(
					new CustomEvent("warungku-toko-changed", {
						detail: { toko_id: tokoId, toko_name: newToko.name },
					}),
				);
			}
		}

		return { success: true, toko: newToko };
	} catch (err: any) {
		console.error("[createTokoForOwner] Error:", err);
		return { success: false, message: err?.message || "Gagal membuat toko baru." };
	}
}

/**
 * Mengambil semua toko milik seorang Pemilik
 */
export async function fetchOwnerStores(pemilikId: string): Promise<TokoItem[]> {
	try {
		const res = await selectData<TokoItem[]>("toko", {
			pemilik_id: `eq.${pemilikId}`,
			order: "created_at.desc",
		});
		return Array.isArray(res) ? res : [];
	} catch (err) {
		console.warn("[fetchOwnerStores] Error:", err);
		return [];
	}
}

/**
 * Mengambil daftar staf/kasir yang ditugaskan di suatu toko
 */
export async function fetchTokoStaff(tokoId: string): Promise<any[]> {
	try {
		const res = await selectData<any[]>("users", {
			toko_id: `eq.${tokoId}`,
			role: `eq.staff`,
			order: "fullname.asc",
		});
		return Array.isArray(res) ? res : [];
	} catch (err) {
		console.warn("[fetchTokoStaff] Error:", err);
		return [];
	}
}
