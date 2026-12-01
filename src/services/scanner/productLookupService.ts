import { INDONESIAN_BARCODE_DIRECTORY } from "./indonesianCatalog";
import type { VisualType } from "../../types";

export interface ExternalProductInfo {
	name: string;
	brand?: string;
	category: "beras" | "dapur" | "mie" | "gas";
	categories?: string[];
	visualType: VisualType;
	unit: string;
	suggestedModalPrice: number;
	suggestedSellPrice: number;
	stepSize: number;
	minSafeStock: number;
	barcode: string;
	source: string;
	imageUrl?: string;
	rawQuantity?: string;
	packaging?: string;
	description?: string;
	rawJson?: Record<string, any>;
}

const barcodeLookupCache = new Map<string, ExternalProductInfo>();

export function clearBarcodeLookupCache(): void {
	barcodeLookupCache.clear();
}

export function inferCategoryAndVisual(
	title: string,
	categoryHint?: string,
): {
	category: "beras" | "dapur" | "mie" | "gas";
	visualType: VisualType;
	unit: string;
	stepSize: number;
} {
	const text = `${title} ${categoryHint || ""}`.toLowerCase();

	if (text.includes("beras") || text.includes("rice")) {
		return { category: "beras", visualType: "beras", unit: "sak", stepSize: 1 };
	}
	if (text.includes("minyak") || text.includes("oil") || text.includes("cooking oil")) {
		return { category: "dapur", visualType: "minyak", unit: "pouch", stepSize: 1 };
	}
	if (text.includes("telur") || text.includes("egg")) {
		return { category: "dapur", visualType: "telur", unit: "kg", stepSize: 1 };
	}
	if (
		text.includes("mie") ||
		text.includes("noodle") ||
		text.includes("indomie") ||
		text.includes("pasta") ||
		text.includes("bihun") ||
		text.includes("soun")
	) {
		return { category: "mie", visualType: "indomie", unit: "pcs", stepSize: 5 };
	}
	if (text.includes("gas") || text.includes("lpg") || text.includes("elpiji")) {
		return { category: "gas", visualType: "gas", unit: "tabung", stepSize: 1 };
	}
	if (
		text.includes("snack") ||
		text.includes("wafer") ||
		text.includes("biscuit") ||
		text.includes("biskuit") ||
		text.includes("chocolate") ||
		text.includes("cokelat") ||
		text.includes("keripik") ||
		text.includes("chiki") ||
		text.includes("taro") ||
		text.includes("oreo")
	) {
		return { category: "dapur", visualType: "snack", unit: "pcs", stepSize: 1 };
	}
	if (
		text.includes("teh") ||
		text.includes("tea") ||
		text.includes("kopi") ||
		text.includes("coffee") ||
		text.includes("susu") ||
		text.includes("milk") ||
		text.includes("jus") ||
		text.includes("juice") ||
		text.includes("soda") ||
		text.includes("cola")
	) {
		return { category: "dapur", visualType: "minuman", unit: "rcg", stepSize: 1 };
	}
	if (
		text.includes("rokok") ||
		text.includes("cigarette") ||
		text.includes("sampoerna") ||
		text.includes("gudang garam") ||
		text.includes("djarum") ||
		text.includes("surya") ||
		text.includes("marlboro")
	) {
		return { category: "dapur", visualType: "rokok", unit: "bks", stepSize: 1 };
	}
	if (
		text.includes("sabun") ||
		text.includes("soap") ||
		/\b(shampoo|sampo)\b/.test(text) ||
		text.includes("deterjen") ||
		text.includes("detergent") ||
		text.includes("rinso") ||
		text.includes("daia") ||
		text.includes("sikat gigi") ||
		text.includes("odol") ||
		text.includes("pewangi") ||
		text.includes("molto")
	) {
		return { category: "dapur", visualType: "sabun", unit: "pcs", stepSize: 1 };
	}
	if (
		text.includes("roti") ||
		text.includes("bread") ||
		text.includes("cake") ||
		text.includes("kue")
	) {
		return { category: "dapur", visualType: "roti", unit: "pcs", stepSize: 1 };
	}
	if (
		text.includes("sarden") ||
		text.includes("sardine") ||
		text.includes("kaleng") ||
		text.includes("kornet")
	) {
		return { category: "dapur", visualType: "kaleng", unit: "klg", stepSize: 1 };
	}
	if (
		text.includes("tepung") ||
		text.includes("terigu") ||
		text.includes("flour") ||
		text.includes("tapioka") ||
		text.includes("maizena")
	) {
		return { category: "dapur", visualType: "tepung", unit: "kg", stepSize: 1 };
	}
	if (
		text.includes("bumbu") ||
		text.includes("masako") ||
		text.includes("royco") ||
		text.includes("kecap") ||
		text.includes("sambal") ||
		text.includes("saus") ||
		text.includes("garam") ||
		text.includes("merica") ||
		text.includes("ketumbar") ||
		text.includes("lada") ||
		text.includes("micin") ||
		text.includes("ajinomoto")
	) {
		return { category: "dapur", visualType: "bumbu", unit: "bks", stepSize: 1 };
	}
	if (
		text.includes("obat") ||
		text.includes("panadol") ||
		text.includes("bodrex") ||
		text.includes("paracetamol") ||
		text.includes("tolak angin") ||
		text.includes("antangin") ||
		text.includes("p3k") ||
		text.includes("vitamin")
	) {
		return { category: "dapur", visualType: "obat", unit: "strip", stepSize: 1 };
	}
	if (
		text.includes("air") ||
		text.includes("aqua") ||
		text.includes("mineral") ||
		text.includes("galon") ||
		text.includes("le minerale") ||
		text.includes("cleo")
	) {
		return { category: "dapur", visualType: "air", unit: "galon", stepSize: 1 };
	}
	if (text.includes("gula") || text.includes("sugar")) {
		return { category: "dapur", visualType: "gula", unit: "bks", stepSize: 1 };
	}

	return { category: "dapur", visualType: "custom", unit: "pcs", stepSize: 1 };
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 10000): Promise<Response> {
	const controller = new AbortController();
	const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
	try {
		return await fetch(url, { ...init, signal: controller.signal });
	} finally {
		clearTimeout(timeoutId);
	}
}

function inferUnitFromQuantity(
	quantity: string | undefined,
	fallbackUnit: string,
	packaging?: string,
	title?: string,
): string {
	const combined = `${quantity || ""} ${packaging || ""} ${title || ""}`.toLowerCase();
	const q = (quantity || "").toLowerCase();

	if (/\b(dus|kardus|karton|carton)\b/.test(combined)) return "dus";
	if (/\b(box|kotak)\b/.test(combined)) return "box";
	if (/\b(\d+)\s*[x×]\s*\d*/.test(q)) {
		const countMatch = q.match(/\b(\d+)\s*[x×]/);
		const count = countMatch ? Number.parseInt(countMatch[1], 10) : 0;
		if (count >= 12) return "dus";
		if (count >= 2) return "box";
	}
	if (/\b(pack|pak)\b/.test(combined)) return "pack";
	if (/\b(renteng|renceng)\b/.test(combined)) return "renteng";
	if (/\b(lusin|dozen)\b/.test(combined)) return "lusin";
	if (q.includes("kg")) return "kg";
	if (q.includes("l") && !q.includes("ml")) return "pouch";
	if (q.includes("ml")) return "botol";
	return fallbackUnit;
}

export function inferRealisticPricing(
	category: "beras" | "dapur" | "mie" | "gas",
	visualType: VisualType,
	unit: string,
	quantityStr?: string,
	categoriesHint?: string,
): { modal: number; sell: number } {
	const q = (quantityStr || "").toLowerCase();
	const cat = (categoriesHint || "").toLowerCase();

	// Deteksi produk makanan ringan / snack / wafer / biskuit / cokelat
	if (
		cat.includes("snack") ||
		cat.includes("wafer") ||
		cat.includes("biscuit") ||
		cat.includes("chocolate") ||
		cat.includes("biskuit") ||
		cat.includes("cokelat")
	) {
		const gramMatch = q.match(/(\d+)\s*g/);
		const grams = gramMatch ? Number.parseInt(gramMatch[1], 10) : 0;
		if (grams > 0 && grams <= 40) {
			return { modal: 1500, sell: 2000 };
		}
		if (grams > 40 && grams <= 150) {
			return { modal: 5000, sell: 6500 };
		}
		return { modal: 8000, sell: 10000 };
	}

	if (category === "mie" || visualType === "indomie") {
		if (unit === "dus") return { modal: 115000, sell: 125000 };
		return { modal: 3100, sell: 3500 };
	}
	if (visualType === "minyak") {
		if (q.includes("2l") || q.includes("2 l") || q.includes("2000")) return { modal: 32000, sell: 35000 };
		if (q.includes("1l") || q.includes("1 l") || q.includes("1000")) return { modal: 16500, sell: 18500 };
		if (unit === "dus") return { modal: 185000, sell: 200000 };
		return { modal: 16500, sell: 18500 };
	}
	if (category === "beras" || visualType === "beras") {
		if (q.includes("5kg") || q.includes("5 kg") || q.includes("5000")) return { modal: 68000, sell: 74000 };
		if (q.includes("10kg") || q.includes("10 kg")) return { modal: 135000, sell: 145000 };
		return { modal: 14000, sell: 15500 };
	}
	if (visualType === "telur") {
		return { modal: 26000, sell: 28500 };
	}
	if (category === "gas" || visualType === "gas") {
		return { modal: 20000, sell: 22000 };
	}
	if (visualType === "gula") {
		if (q.includes("1kg") || q.includes("1 kg")) return { modal: 16000, sell: 18000 };
		return { modal: 9000, sell: 11000 };
	}
	return { modal: 10000, sell: 12500 };
}

/**
 * Membersihkan dan mengekstrak daftar tag/kategori dari data produk API eksternal (Open Food Facts dll.)
 */
export function extractCleanCategoryTags(prod: any): string[] {
	if (!prod) return [];
	const rawTags: string[] = [];

	if (Array.isArray(prod.categories_tags)) {
		for (const tag of prod.categories_tags) {
			if (typeof tag === "string") {
				const cleaned = tag.replace(/^[a-z]{2}:/i, "").trim();
				if (
					cleaned &&
					!cleaned.includes("all-products") &&
					!cleaned.includes("categories-known") &&
					!cleaned.includes("code-") &&
					!cleaned.includes("properties")
				) {
					const formatted = cleaned
						.split(/[-_]+/)
						.map((w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
						.join(" ");
					rawTags.push(formatted);
				}
			}
		}
	} else if (typeof prod.categories === "string") {
		const parts = prod.categories.split(",");
		for (const part of parts) {
			const cleaned = part.trim();
			if (cleaned && !cleaned.toLowerCase().includes("all-products")) {
				const formatted = cleaned
					.split(/\s+/)
					.map((w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
					.join(" ");
				rawTags.push(formatted);
			}
		}
	}

	// Hilangkan duplikat case-insensitive
	const seen = new Set<string>();
	const result: string[] = [];
	for (const t of rawTags) {
		const lower = t.toLowerCase();
		if (!seen.has(lower)) {
			seen.add(lower);
			result.push(t);
		}
	}

	return result.slice(0, 8);
}

/**
 * Query resmi ke Barcode Lookup API (barcodelookup.com) jika API Key tersedia
 */
async function lookupFromBarcodeLookup(
	cleanBarcode: string,
	apiKey: string,
): Promise<ExternalProductInfo | null> {
	try {
		const targetUrl = `https://api.barcodelookup.com/v3/products?barcode=${encodeURIComponent(cleanBarcode)}&key=${encodeURIComponent(apiKey)}`;
		const response = await fetchWithTimeout(targetUrl, {
			headers: { Accept: "application/json" },
		});
		if (!response.ok) return null;

		const data = await response.json();
		if (data?.products && data.products.length > 0) {
			const prod = data.products[0];
			const title = prod.title || prod.product_name || "";
			if (title.trim()) {
				const inferred = inferCategoryAndVisual(title, prod.category);
				const breadcrumbs = prod.category
					? prod.category
							.split(/[>,]/)
							.map((s: string) => s.trim())
							.filter(Boolean)
					: [];
				return {
					name: title.trim(),
					brand: prod.brand || prod.manufacturer || undefined,
					category: inferred.category,
					categories: breadcrumbs.length > 0 ? breadcrumbs.slice(0, 8) : undefined,
					visualType: inferred.visualType,
					unit: inferred.unit,
					suggestedModalPrice: 10000,
					suggestedSellPrice: 12500,
					stepSize: inferred.stepSize,
					minSafeStock: 5,
					barcode: cleanBarcode,
					source: "Barcode Lookup",
				};
			}
		}
	} catch (e) {
		console.warn("[Scanner] Barcode Lookup API failed:", e);
	}
	return null;
}

/**
 * Query Custom External Barcode API jika dikonfigurasi lewat VITE_BARCODE_API_URL
 */
async function lookupFromCustomExternalApi(
	cleanBarcode: string,
	apiUrl: string,
	apiKey?: string,
): Promise<ExternalProductInfo | null> {
	try {
		const targetUrl = apiUrl.includes("{barcode}")
			? apiUrl.replace("{barcode}", encodeURIComponent(cleanBarcode))
			: apiUrl.includes("?")
				? `${apiUrl}&barcode=${encodeURIComponent(cleanBarcode)}`
				: `${apiUrl.replace(/\/$/, "")}/${encodeURIComponent(cleanBarcode)}`;

		const headers: Record<string, string> = { Accept: "application/json" };
		if (apiKey) {
			headers["x-api-key"] = apiKey;
			headers["Authorization"] = `Bearer ${apiKey}`;
		}

		const response = await fetchWithTimeout(targetUrl, { headers });
		if (!response.ok) return null;

		const raw = await response.json();
		const item = raw?.product || raw?.data || raw?.item || (Array.isArray(raw?.items) ? raw.items[0] : raw);
		const title = item?.name || item?.title || item?.product_name || item?.nama || "";
		if (!title || typeof title !== "string" || !title.trim()) return null;

		const inferred = inferCategoryAndVisual(title, item?.category || item?.kategori);
		const modalPrice = Number(item?.modalPrice ?? item?.modal_price ?? item?.harga_beli ?? item?.buy_price ?? 10000);
		const sellPrice = Number(item?.sellPrice ?? item?.sell_price ?? item?.harga_jual ?? item?.price ?? Math.round(modalPrice * 1.2));

		return {
			name: title.trim(),
			brand: item?.brand || item?.merek || item?.supplier || undefined,
			category: item?.category && ["beras", "dapur", "mie", "gas"].includes(item.category) ? item.category : inferred.category,
			visualType: inferred.visualType,
			unit: item?.unit || item?.satuan || inferred.unit,
			suggestedModalPrice: Number.isFinite(modalPrice) && modalPrice > 0 ? modalPrice : 10000,
			suggestedSellPrice: Number.isFinite(sellPrice) && sellPrice > 0 ? sellPrice : 12500,
			stepSize: inferred.stepSize,
			minSafeStock: 5,
			barcode: cleanBarcode,
			source: "API Barcode Eksternal",
		};
	} catch (e) {
		console.warn("[Scanner] Custom External Barcode API failed:", e);
		return null;
	}
}

/**
 * Memetakan payload JSON Open Food Facts ke model data flat formulir produk Warungku
 */
export function parseOpenFoodFactsProduct(
	data: any,
	cleanBarcode: string,
): ExternalProductInfo | null {
	const isFound =
		data &&
		(data.status === 1 ||
			data.status === "1" ||
			data.status === "success" ||
			data.result?.id === "product_found") &&
		data.product;
	if (!isFound) return null;

	const prod = data.product;
	const title =
		prod.product_name_id ||
		prod.product_name ||
		prod.product_name_en ||
		prod.generic_name ||
		"";

	if (!title || !title.trim()) return null;

	const brand = prod.brands || prod.brand_owner || undefined;
	const categoriesList = Array.isArray(prod.categories_tags)
		? prod.categories_tags.join(" ")
		: typeof prod.categories === "string"
			? prod.categories
			: "";
	const inferred = inferCategoryAndVisual(title, categoriesList);
	const unit = inferUnitFromQuantity(prod.quantity, inferred.unit, prod.packaging, title);
	const pricing = inferRealisticPricing(
		inferred.category,
		inferred.visualType,
		unit,
		prod.quantity,
		categoriesList,
	);
	const imageUrl =
		prod.image_front_url ||
		prod.image_url ||
		prod.image_front_small_url ||
		prod.selected_images?.front?.display?.en ||
		undefined;

	const extractedTags = extractCleanCategoryTags(prod);

	return {
		name: title.trim(),
		brand,
		category: inferred.category,
		categories: extractedTags.length > 0 ? extractedTags : undefined,
		visualType: inferred.visualType,
		unit,
		suggestedModalPrice: pricing.modal,
		suggestedSellPrice: pricing.sell,
		stepSize: inferred.stepSize,
		minSafeStock: 5,
		barcode: prod.code || cleanBarcode,
		source: "Open Food Facts",
		imageUrl,
		rawQuantity: prod.quantity || undefined,
		packaging: prod.packaging || undefined,
		description: prod.ingredients_text || prod.generic_name || undefined,
		rawJson: prod,
	};
}

/**
 * Query resmi ke Open Food Facts API (https://openfoodfacts.github.io/openfoodfacts-server/api/)
 * Mengambil JSON produk dan menyesuaikan secara otomatis ke field datar form produk Warungku.
 */
export async function lookupFromOpenFoodFacts(
	barcode: string,
): Promise<ExternalProductInfo | null> {
	const cleanBarcode = barcode.trim();
	if (!cleanBarcode) return null;

	// 1. Coba melalui Rust IPC (Tauri) jika tersedia - melewati batas sandbox browser & CORS
	if (typeof window !== "undefined" && ((window as any).__TAURI_INTERNALS__ || (window as any).__TAURI__)) {
		try {
			const { invoke } = await import("@tauri-apps/api/core");
			const rawText = await invoke<string>("open_food_facts_fetch", { barcode: cleanBarcode });
			if (rawText) {
				const data = JSON.parse(rawText);
				const parsed = parseOpenFoodFactsProduct(data, cleanBarcode);
				if (parsed) return parsed;
			}
		} catch (e) {
			console.warn("[Scanner] Tauri Rust open_food_facts_fetch failed, falling back to browser fetch:", e);
		}
	}

	// 2. Fallback ke browser fetch standar (CORS-friendly dengan timeout 10 detik)
	const fields = [
		"code",
		"product_name",
		"product_name_id",
		"product_name_en",
		"generic_name",
		"brands",
		"brand_owner",
		"categories",
		"categories_tags",
		"quantity",
		"packaging",
		"image_front_url",
		"image_url",
		"image_front_small_url",
		"ingredients_text",
		"stores",
	].join(",");

	// Dukungan toleransi kode 12 vs 13 digit (UPC vs EAN)
	const barcodeCandidates = [cleanBarcode];
	if (cleanBarcode.length === 12) {
		barcodeCandidates.push(`0${cleanBarcode}`);
	} else if (cleanBarcode.length === 13 && cleanBarcode.startsWith("0")) {
		barcodeCandidates.push(cleanBarcode.slice(1));
	}

	const headers = {
		Accept: "application/json",
	};

	for (const candidate of barcodeCandidates) {
		const endpoints = [
			`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(candidate)}.json?fields=${fields}`,
			`https://id.openfoodfacts.org/api/v2/product/${encodeURIComponent(candidate)}.json?fields=${fields}`,
			`https://world.openfoodfacts.net/api/v2/product/${encodeURIComponent(candidate)}.json?fields=${fields}`,
		];

		for (const url of endpoints) {
			try {
				const response = await fetchWithTimeout(url, { headers }, 10000);
				if (!response.ok) continue;

				const data = await response.json();
				const parsed = parseOpenFoodFactsProduct(data, cleanBarcode);
				if (parsed) return parsed;
			} catch (err) {
				// Coba endpoint selanjutnya
			}
		}
	}

	return null;
}

/**
 * Query keluarga API Open*Facts (Open Products Facts, Open Beauty Facts)
 */
async function lookupFromOpenFacts(
	cleanBarcode: string,
	endpointUrl: string,
	sourceLabel: string,
): Promise<ExternalProductInfo | null> {
	try {
		const response = await fetchWithTimeout(endpointUrl, {
			headers: {
				Accept: "application/json",
				"User-Agent": "WarungkuApp - Android/Web - Version 1.0 (https://warungku.id)",
				"Api-User-Agent": "WarungkuApp/1.0 (https://warungku.id)",
			},
		});
		if (!response.ok) return null;

		const data = await response.json();
		if (data?.status === 1 && data?.product) {
			const prod = data.product;
			const title =
				prod.product_name_id ||
				prod.product_name ||
				prod.product_name_en ||
				prod.generic_name ||
				"";

			if (title.trim()) {
				const brand = prod.brands || prod.brand_owner || undefined;
				const inferred = inferCategoryAndVisual(title, prod.categories);
				const unit = inferUnitFromQuantity(prod.quantity, inferred.unit, prod.packaging, title);
				const pricing = inferRealisticPricing(inferred.category, inferred.visualType, unit, prod.quantity);
				const imageUrl = prod.image_front_url || prod.image_url || undefined;
				const extractedTags = extractCleanCategoryTags(prod);
				return {
					name: title.trim(),
					brand,
					category: inferred.category,
					categories: extractedTags.length > 0 ? extractedTags : undefined,
					visualType: inferred.visualType,
					unit,
					suggestedModalPrice: pricing.modal,
					suggestedSellPrice: pricing.sell,
					stepSize: inferred.stepSize,
					minSafeStock: 5,
					barcode: prod.code || cleanBarcode,
					source: sourceLabel,
					imageUrl,
					rawQuantity: prod.quantity || undefined,
					packaging: prod.packaging || undefined,
					description: prod.ingredients_text || undefined,
					rawJson: prod,
				};
			}
		}
	} catch (e) {
		console.warn(`[Scanner] ${sourceLabel} lookup failed:`, e);
	}
	return null;
}

/**
 * Mencari data produk lengkap dari database eksternal berdasarkan kode barcode.
 * Cascading resolver:
 * 1. Direktori Master Sembako Indonesia (instan & akurat untuk produk warung)
 * 2. Open Food Facts REST API v2 (Prioritas Utama Makanan & Minuman)
 * 3. Barcode Lookup resmi (jika VITE_BARCODE_LOOKUP_API_KEY disetel)
 * 4. Custom External Barcode API (jika VITE_BARCODE_API_URL dikonfigurasi)
 * 5. Open Products Facts & Open Beauty Facts (kebutuhan rumah tangga & kebersihan)
 * 6. UPCitemdb REST API (produk ritel umum)
 */
export async function lookupProductDetails(
	barcode: string,
): Promise<ExternalProductInfo | null> {
	const cleanBarcode = barcode.trim();
	if (!cleanBarcode) return null;

	const cached = barcodeLookupCache.get(cleanBarcode);
	if (cached) return cached;

	// 1. Cek Direktori Master Sembako & FMCG Indonesia terlebih dahulu
	if (INDONESIAN_BARCODE_DIRECTORY[cleanBarcode]) {
		const item = INDONESIAN_BARCODE_DIRECTORY[cleanBarcode];
		const defaultTags = [
			item.category.charAt(0).toUpperCase() + item.category.slice(1),
			"Sembako",
		];
		const result: ExternalProductInfo = {
			name: item.name,
			brand: item.brand,
			category: item.category,
			categories: defaultTags,
			visualType: item.visualType,
			unit: item.unit,
			suggestedModalPrice: item.modalPrice,
			suggestedSellPrice: item.sellPrice,
			stepSize: item.stepSize,
			minSafeStock: item.minSafeStock,
			barcode: cleanBarcode,
			source: "Katalog Sembako Indonesia",
		};
		barcodeLookupCache.set(cleanBarcode, result);
		return result;
	}

	// 2. Query Open Food Facts REST API v2 (Prioritas Utama untuk Produk Makanan & Minuman)
	const offResult = await lookupFromOpenFoodFacts(cleanBarcode);
	if (offResult) {
		barcodeLookupCache.set(cleanBarcode, offResult);
		return offResult;
	}

	// 3. Cek Barcode Lookup resmi (barcodelookup.com) jika VITE_BARCODE_LOOKUP_API_KEY disetel
	const barcodeLookupKey = (
		(import.meta as any)?.env?.VITE_BARCODE_LOOKUP_API_KEY ||
		(globalThis as any)?.process?.env?.VITE_BARCODE_LOOKUP_API_KEY
	) as string | undefined;
	if (barcodeLookupKey && barcodeLookupKey.trim()) {
		const blRes = await lookupFromBarcodeLookup(cleanBarcode, barcodeLookupKey.trim());
		if (blRes) {
			barcodeLookupCache.set(cleanBarcode, blRes);
			return blRes;
		}
	}

	// 4. Cek Custom External Barcode API bila dikonfigurasi di environment
	const customApiUrl = (
		(import.meta as any)?.env?.VITE_BARCODE_API_URL ||
		(globalThis as any)?.process?.env?.VITE_BARCODE_API_URL
	) as string | undefined;
	const customApiKey = (
		(import.meta as any)?.env?.VITE_BARCODE_API_KEY ||
		(globalThis as any)?.process?.env?.VITE_BARCODE_API_KEY
	) as string | undefined;
	if (customApiUrl && customApiUrl.trim()) {
		const customRes = await lookupFromCustomExternalApi(
			cleanBarcode,
			customApiUrl.trim(),
			customApiKey?.trim(),
		);
		if (customRes) {
			barcodeLookupCache.set(cleanBarcode, customRes);
			return customRes;
		}
	}

	// 4. Query Open Products Facts & Open Beauty Facts (kebutuhan rumah tangga, sabun, sampo)
	const opfResult = await lookupFromOpenFacts(
		cleanBarcode,
		`https://world.openproductsfacts.org/api/v0/product/${encodeURIComponent(cleanBarcode)}.json`,
		"Open Products Facts",
	);
	if (opfResult) {
		barcodeLookupCache.set(cleanBarcode, opfResult);
		return opfResult;
	}

	const obfResult = await lookupFromOpenFacts(
		cleanBarcode,
		`https://world.openbeautyfacts.org/api/v0/product/${encodeURIComponent(cleanBarcode)}.json`,
		"Open Beauty Facts",
	);
	if (obfResult) {
		barcodeLookupCache.set(cleanBarcode, obfResult);
		return obfResult;
	}

	// 5. Query UPCitemdb REST API (Fallback untuk produk umum)
	try {
		const response = await fetchWithTimeout(
			`https://api.upcitemdb.com/prod/trial/lookup?upc=${encodeURIComponent(cleanBarcode)}`,
			{ headers: { Accept: "application/json" } },
		);

		if (response.ok) {
			const data = await response.json();
			if (data.items && data.items.length > 0) {
				const item = data.items[0];
				const title = item.title || "";
				if (title.trim()) {
					const inferred = inferCategoryAndVisual(title, item.category);
					const itemTags = item.category
						? item.category.split(/[>,]/).map((s: string) => s.trim()).filter(Boolean)
						: undefined;
					const result: ExternalProductInfo = {
						name: title.trim(),
						brand: item.brand || undefined,
						category: inferred.category,
						categories: itemTags && itemTags.length > 0 ? itemTags.slice(0, 8) : undefined,
						visualType: inferred.visualType,
						unit: inferred.unit,
						suggestedModalPrice: item.lowest_recorded_price ? Math.round(item.lowest_recorded_price * 15000) : 10000,
						suggestedSellPrice: item.highest_recorded_price ? Math.round(item.highest_recorded_price * 15000) : 12500,
						stepSize: inferred.stepSize,
						minSafeStock: 5,
						barcode: cleanBarcode,
						source: "UPCitemdb",
					};
					barcodeLookupCache.set(cleanBarcode, result);
					return result;
				}
			}
		}
	} catch (e) {
		console.warn("[Scanner] UPCitemdb lookup failed:", e);
	}

	return null;
}
