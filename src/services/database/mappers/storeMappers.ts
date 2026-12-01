import type {
	SembakoItem,
	KasirSaleTransaction,
	CustomerKasbon,
	KasbonTransaction,
	CicilanHistoryEntry,
	InventoryProduct,
} from "../../../types";

/**
 * Maps raw database barang record to SembakoItem for cash register / catalog
 */
export function mapDbBarangToSembako(item: any): Omit<SembakoItem, "qty"> {
	let iconType: SembakoItem["iconType"] = "custom";
	const vt = (item.visual_type || item.category || "").toLowerCase();
	if (vt.includes("beras") || vt.includes("rice")) iconType = "rice";
	else if (vt.includes("minyak") || vt.includes("oil")) iconType = "oil";
	else if (vt.includes("telur") || vt.includes("egg")) iconType = "egg";
	else if (vt.includes("gula") || vt.includes("sugar")) iconType = "sugar";
	else if (vt.includes("sabun") || vt.includes("soap")) iconType = "soap";

	let cat: "pokok" | "minuman" | "dapur" = "dapur";
	const rawCat = (item.category || "").toLowerCase();
	if (rawCat === "beras" || rawCat === "pokok") cat = "pokok";
	else if (rawCat === "minuman") cat = "minuman";

	return {
		id: item.id,
		name: item.name,
		unitPrice: Number(item.harga_jual) || 0,
		unit: item.unit || "pcs",
		iconType,
		category: cat,
		stock: Number(item.stock) || 0,
		imageUrl: item.image_url || item.imageUrl || undefined,
	};
}

/**
 * Maps raw database sale/transaction record to KasirSaleTransaction
 */
export function mapDbSaleToKasirSale(sale: any): KasirSaleTransaction {
	return {
		id: sale.id,
		invoiceNo:
			sale.invoice_number ||
			sale.invoiceNo ||
			`#WB-${String(sale.id).slice(0, 6)}`,
		time: sale.time || "Hari ini",
		customerName: sale.customer_name || sale.customerName || "Pembeli Umum",
		method: (sale.payment_method ||
			sale.method ||
			"tunai") as "tunai" | "qris" | "kasbon",
		items: Array.isArray(sale.items) ? sale.items : [],
		totalBelanja:
			Number(sale.total_price || sale.totalBelanja || sale.grand_total) || 0,
		cashReceived: Number(sale.cash_received || sale.cashReceived) || 0,
		changeAmount: Number(sale.change_returned || sale.changeAmount) || 0,
		createdAt: sale.created_at || sale.createdAt || undefined,
	};
}

/**
 * Joins customer rows with their respective transactions and cicilan history
 */
export function buildCustomersWithRelations(
	rawCustomers: any[],
	rawTx: any[] = [],
	rawCicilan: any[] = [],
): CustomerKasbon[] {
	return rawCustomers.map((d) => {
		const custTx: KasbonTransaction[] = rawTx
			.filter((t) => t.pelanggan_id === d.id)
			.map((t) => ({
				id: t.id,
				date: t.date || "Baru saja",
				dueDate: t.due_date || t.dueDate || "-",
				dueDateLabel:
					t.due_date_label ||
					t.dueDateLabel ||
					(t.due_date ? `Tempo ${t.due_date}` : "-"),
				items: Array.isArray(t.items) ? t.items : [],
				totalBelanja: Number(t.total_belanja || t.totalBelanja) || 0,
				dpAmount: Number(t.dp_amount || t.dpAmount) || 0,
				sisaKasbon: Number(t.sisa_kasbon || t.sisaKasbon) || 0,
				note: t.note,
				sendWa: !!t.send_wa,
			}));

		const custCicilan: CicilanHistoryEntry[] = rawCicilan
			.filter((c) => c.pelanggan_id === d.id)
			.map((c) => ({
				id: c.id,
				type: (c.type || "cicilan") as "cicilan" | "awal",
				amount: Number(c.amount) || 0,
				methodLabel: c.method_label || c.methodLabel || "Tunai Warung",
				methodBadgeType: (c.method_badge_type ||
					c.methodBadgeType ||
					"tunai") as "tunai" | "qris" | "awal",
				subtitle: c.subtitle || "Diterima kasir",
				dateTime: c.date_time || c.dateTime || "Baru saja",
				rightMeta: c.right_meta || c.rightMeta || "-",
				rightMetaDanger: !!(c.right_meta_danger || c.rightMetaDanger),
			}));

		const rincian =
			custTx.length > 0 && custTx[0].items.length > 0 ? custTx[0].items : [];

		return {
			id: d.id,
			initials: d.initials || d.name?.slice(0, 2).toUpperCase() || "PL",
			name: d.name,
			displayName: d.displayName || d.name,
			isLangganan:
				d.isLangganan !== undefined ? !!d.isLangganan : !!d.is_langganan,
			rtBlok: d.rtBlok || d.rt_blok || "RT 01",
			addressLabel:
				d.addressLabel || d.address_label || `Warga ${d.rt_blok || "RT 01"}`,
			phone: d.phone || "0812-0000-0000",
			activeKasbon: Number(d.activeKasbon ?? d.active_kasbon) || 0,
			totalInitialKasbon:
				Number(d.totalInitialKasbon ?? d.total_initial_kasbon) || 0,
			paidCicilan: Number(d.paidCicilan ?? d.paid_cicilan) || 0,
			lastCicilLabel: d.lastCicilLabel || d.last_cicil_label || "-",
			dueDate: d.dueDate || d.due_date || "-",
			dueLimitDate: d.dueLimitDate || d.due_limit_date || "-",
			dueStatus: d.dueStatus || d.due_status || "aman",
			dueBadgeText:
				d.dueBadgeText ||
				d.due_badge_text ||
				(d.due_date ? `Tempo ${d.due_date}` : "Aman"),
			dueBadgeType: d.dueBadgeType || d.due_badge_type || "neutral",
			borderAccent: d.borderAccent || d.border_accent || "emerald",
			txCode: d.txCode || d.tx_code || `#KB-${String(d.id).slice(0, 6)}`,
			txCreatedDateTime:
				d.txCreatedDateTime || d.tx_created_date_time || "Baru saja",
			txCashierName: d.txCashierName || d.tx_cashier_name || "Kasir Warung",
			txDateLabel: d.txDateLabel || d.tx_date_label || "Pelanggan",
			txRightLabel: d.txRightLabel || d.tx_right_label || "Kasbon",
			txRightColor: d.txRightColor || d.tx_right_color || "green",
			txIconType: d.txIconType || d.tx_icon_type || "bag",
			itemsSummary: d.itemsSummary || d.items_summary || "Catatan kasbon",
			rincianItems: rincian,
			cicilanHistory: custCicilan,
			amountLabel: (d.amountLabel ||
				d.amount_label ||
				"Total Kasbon") as "Total Kasbon" | "Sisa Tagihan",
			amountColor: (d.amountColor ||
				d.amount_color ||
				"dark") as "danger" | "amber" | "dark",
			amountStacked:
				d.amountStacked !== undefined ? !!d.amountStacked : !!d.amount_stacked,
			lastUpdated: d.lastUpdated || d.last_updated || "Baru saja",
			avatarBg: d.avatarBg || d.avatar_bg || "#fed7aa",
			avatarText: d.avatarText || d.avatar_text || "#9a3412",
			note: d.note,
			transactions: custTx,
		};
	});
}

/**
 * Maps raw database barang record to InventoryProduct
 */
export function mapDbToInventoryProduct(b: any): InventoryProduct {
	let cat: InventoryProduct["category"] = "dapur";
	const rawCat = (b.category || "").toLowerCase();
	if (rawCat === "beras" || rawCat === "mie" || rawCat === "gas") {
		cat = rawCat;
	}

	let vt: InventoryProduct["visualType"] = "minyak";
	const rawVt = (b.visual_type || b.visualType || b.category || "").toLowerCase();
	const validVisualTypes: InventoryProduct["visualType"][] = [
		"beras",
		"minyak",
		"telur",
		"gula",
		"indomie",
		"gas",
		"snack",
		"minuman",
		"sabun",
		"rokok",
		"tepung",
		"bumbu",
		"obat",
		"kaleng",
		"roti",
		"air",
		"custom",
	];
	if (validVisualTypes.includes(rawVt as any)) {
		vt = rawVt as InventoryProduct["visualType"];
	}

	let categories: string[] | undefined = undefined;
	if (Array.isArray(b.categories)) {
		categories = b.categories.map((c: any) => String(c).trim()).filter(Boolean);
	} else if (typeof b.categories === "string" && b.categories.trim()) {
		try {
			const parsed = JSON.parse(b.categories);
			if (Array.isArray(parsed)) {
				categories = parsed.map((c: any) => String(c).trim()).filter(Boolean);
			} else {
				categories = b.categories.split(",").map((s: string) => s.trim()).filter(Boolean);
			}
		} catch {
			categories = b.categories.split(",").map((s: string) => s.trim()).filter(Boolean);
		}
	}

	return {
		id: b.id,
		name: b.name,
		sku: b.sku || `SKU-${String(b.id).slice(0, 4)}`,
		barcode: b.barcode || "Tanpa Barcode",
		modalPrice: Number(b.harga_beli) || 0,
		sellPrice: Number(b.harga_jual) || 0,
		stock: Number(b.stock) || 0,
		minSafeStock: Number(b.min_stock) || 5,
		unit: b.unit || "pcs",
		stepSize: Number(b.step_size) || 1,
		category: cat,
		categories,
		supplierName: b.supplier || "",
		visualType: vt,
		imageUrl: b.image_url || b.imageUrl || undefined,
	};
}
