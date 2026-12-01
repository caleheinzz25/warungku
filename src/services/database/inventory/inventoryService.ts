import { selectData } from "../core/supabaseClient";

/**
 * Mencari data produk dari database berdasarkan barcode / SKU
 */
export async function findProductByBarcode(
	barcode: string,
	toko_id?: string,
): Promise<any | null> {
	try {
		const barangQuery: Record<string, string> = { sku: `eq.${barcode}` };
		if (toko_id) {
			barangQuery.toko_id = `eq.${toko_id}`;
		}
		const resBarang = await selectData<any[]>("barang", barangQuery);
		if (resBarang && resBarang.length > 0) {
			return resBarang[0];
		}

		const resBarcode = await selectData<any[]>("barcode", {
			barcode: `eq.${barcode}`,
		});
		if (resBarcode && resBarcode.length > 0) {
			const barangId = resBarcode[0].barang_id;
			const resBarangById = await selectData<any[]>("barang", {
				id: `eq.${barangId}`,
			});
			if (resBarangById && resBarangById.length > 0) {
				return resBarangById[0];
			}
		}
	} catch (err) {
		console.error("[inventoryService] Error finding product by barcode:", err);
	}
	return null;
}
