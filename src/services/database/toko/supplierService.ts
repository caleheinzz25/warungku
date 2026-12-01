import { generateUUID } from "../core/supabaseClient";

export interface SupplierItem {
	id: string;
	name: string;
	phone?: string;
	createdAt: string;
}

const SUPPLIERS_KEY_PREFIX = "warungku_suppliers_";

function getStorageKey(tokoId?: string | null): string {
	return `${SUPPLIERS_KEY_PREFIX}${tokoId || "default"}`;
}

/**
 * Mengambil seluruh daftar pemasok terdaftar untuk toko tertentu
 */
export function getSuppliers(tokoId?: string | null): SupplierItem[] {
	try {
		if (typeof localStorage === "undefined") return [];
		const raw = localStorage.getItem(getStorageKey(tokoId));
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
}

function saveSuppliers(tokoId: string | null | undefined, list: SupplierItem[]): void {
	try {
		if (typeof localStorage === "undefined") return;
		localStorage.setItem(getStorageKey(tokoId), JSON.stringify(list));
		if (typeof window !== "undefined") {
			window.dispatchEvent(new CustomEvent("warungku-suppliers-changed"));
		}
	} catch (err) {
		console.warn("[supplierService] Failed to save suppliers:", err);
	}
}

/**
 * Menambahkan pemasok baru ke daftar pemasok toko (bisa banyak pemasok, tanpa duplikat nama)
 */
export function addSupplier(
	tokoId: string | null | undefined,
	name: string,
	phone?: string,
): { success: boolean; supplier?: SupplierItem; message?: string } {
	const cleanName = name.trim();
	if (!cleanName) {
		return { success: false, message: "Nama pemasok wajib diisi." };
	}

	const list = getSuppliers(tokoId);
	if (list.some((s) => s.name.toLowerCase() === cleanName.toLowerCase())) {
		return { success: false, message: `Pemasok "${cleanName}" sudah terdaftar.` };
	}

	const newSupplier: SupplierItem = {
		id: generateUUID(),
		name: cleanName,
		phone: phone?.trim() || undefined,
		createdAt: new Date().toISOString(),
	};

	const updated = [...list, newSupplier];
	saveSuppliers(tokoId, updated);
	return { success: true, supplier: newSupplier };
}

/**
 * Menghapus pemasok dari daftar pemasok toko
 */
export function removeSupplier(tokoId: string | null | undefined, supplierId: string): void {
	const list = getSuppliers(tokoId);
	const updated = list.filter((s) => s.id !== supplierId);
	saveSuppliers(tokoId, updated);
}
