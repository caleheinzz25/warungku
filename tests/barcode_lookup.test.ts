import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import {
  lookupProductDetails,
  lookupFromOpenFoodFacts,
  parseOpenFoodFactsProduct,
  extractCleanCategoryTags,
  inferCategoryAndVisual,
  clearBarcodeLookupCache,
} from "../src/services/scanner/productLookupService";

describe("External Barcode API Lookup (Auto-Input Produk)", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    clearBarcodeLookupCache();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("mengenali produk lokal dari Direktori Master Sembako Indonesia tanpa request jaringan", async () => {
    const res = await lookupProductDetails("89912345678");
    expect(res).not.toBeNull();
    expect(res?.name).toBe("Beras Ramos Setra 5kg");
    expect(res?.category).toBe("beras");
    expect(res?.source).toBe("Katalog Sembako Indonesia");
  });

  it("mengambil data produk dari Open Food Facts API v2 jika tidak ada di katalog lokal", async () => {
    globalThis.fetch = (async (url: string | URL | Request) => {
      const target = String(url);
      if (target.includes("world.openfoodfacts.org")) {
        return new Response(
          JSON.stringify({
            status: 1,
            product: {
              product_name_id: "Indomie Goreng Spesial 85g",
              brands: "Indofood",
              categories: "Instant noodles",
              quantity: "85 g",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("Not found", { status: 404 });
    }) as typeof fetch;

    const res = await lookupProductDetails("8998866200011");
    expect(res).not.toBeNull();
    expect(res?.name).toBe("Indomie Goreng Spesial 85g");
    expect(res?.brand).toBe("Indofood");
    expect(res?.category).toBe("mie");
    expect(res?.source).toBe("Open Food Facts");
  });

  it("jatuh ke Open Products Facts / Open Beauty Facts jika Open Food Facts tidak menemukan", async () => {
    globalThis.fetch = (async (url: string | URL | Request) => {
      const target = String(url);
      if (target.includes("world.openbeautyfacts.org")) {
        return new Response(
          JSON.stringify({
            status: 1,
            product: {
              product_name: "Sabun Mandi Cair Lifebuoy 450ml",
              brands: "Unilever",
              quantity: "450 ml",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(JSON.stringify({ status: 0 }), { status: 200 });
    }) as typeof fetch;

    const res = await lookupProductDetails("8999999000123");
    expect(res).not.toBeNull();
    expect(res?.name).toBe("Sabun Mandi Cair Lifebuoy 450ml");
    expect(res?.unit).toBe("botol");
    expect(res?.source).toBe("Open Beauty Facts");
  });

  it("mengambil data dari Barcode Lookup API jika API key disetel", async () => {
    process.env.VITE_BARCODE_LOOKUP_API_KEY = "test-fake-key";

    globalThis.fetch = (async (url: string | URL | Request) => {
      const target = String(url);
      if (target.includes("api.barcodelookup.com")) {
        return new Response(
          JSON.stringify({
            products: [
              {
                title: "Teh Botol Sosro Kotak 250ml",
                brand: "Sosro",
                category: "Beverages",
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("Not found", { status: 404 });
    }) as typeof fetch;

    const res = await lookupProductDetails("8992388111000");
    expect(res).not.toBeNull();
    expect(res?.name).toBe("Teh Botol Sosro Kotak 250ml");
    expect(res?.brand).toBe("Sosro");
    expect(res?.source).toBe("Barcode Lookup");

    // Reset env
    delete process.env.VITE_BARCODE_LOOKUP_API_KEY;
  });

  it("lookupFromOpenFoodFacts memetakan JSON Open Food Facts ke kolom form produk secara lengkap", async () => {
    globalThis.fetch = (async (url: string | URL | Request) => {
      const target = String(url);
      if (target.includes("openfoodfacts")) {
        return new Response(
          JSON.stringify({
            code: "0089686120073",
            status: 1,
            product: {
              code: "0089686120073",
              product_name_id: "Indomie Mi Goreng Rasa Ayam Panggang",
              product_name: "Indomie Instant Noodles Grilled Chicken",
              brands: "Indomie, Indofood",
              brand_owner: "PT Indofood CBP Sukses Makmur Tbk",
              categories: "Instant noodles, Mie instan",
              categories_tags: ["en:plant-based-foods", "en:noodles", "en:instant-noodles"],
              quantity: "85 g",
              packaging: "plastik sachet",
              image_front_url: "https://images.openfoodfacts.org/images/products/indomie.jpg",
              ingredients_text: "Tepung terigu, minyak nabati, garam, bumbu rasa ayam",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("Not found", { status: 404 });
    }) as typeof fetch;

    const res = await lookupFromOpenFoodFacts("0089686120073");
    expect(res).not.toBeNull();
    expect(res?.name).toBe("Indomie Mi Goreng Rasa Ayam Panggang");
    expect(res?.brand).toBe("Indomie, Indofood");
    expect(res?.category).toBe("mie");
    expect(res?.visualType).toBe("indomie");
    expect(res?.unit).toBe("pcs");
    expect(res?.suggestedModalPrice).toBe(3100);
    expect(res?.suggestedSellPrice).toBe(3500);
    expect(res?.stepSize).toBe(5);
    expect(res?.minSafeStock).toBe(5);
    expect(res?.barcode).toBe("0089686120073");
    expect(res?.imageUrl).toBe("https://images.openfoodfacts.org/images/products/indomie.jpg");
    expect(res?.rawQuantity).toBe("85 g");
    expect(res?.packaging).toBe("plastik sachet");
    expect(res?.description).toBe("Tepung terigu, minyak nabati, garam, bumbu rasa ayam");
    expect(res?.source).toBe("Open Food Facts");
    expect(res?.rawJson).toBeDefined();
    expect(res?.rawJson?.brand_owner).toBe("PT Indofood CBP Sukses Makmur Tbk");
  });

  it("parseOpenFoodFactsProduct memproses contoh JSON Superstar T 8996001355046 dari pengguna", () => {
    const userPayload = {
      code: "8996001355046",
      errors: [],
      product: {
        _id: "8996001355046",
        brands: "Mayora",
        categories_tags: [
          "en:snacks",
          "en:sweet-snacks",
          "en:biscuits-and-cakes",
          "en:biscuits-and-crackers",
          "en:biscuits",
          "en:wafers",
          "en:chocolate-biscuits",
          "en:stuffed-wafers",
          "en:chocolate-stuffed-wafers"
        ],
        code: "8996001355046",
        packaging: "plastic",
        product_name: "Superstar T",
        product_name_en: "Superstar T",
        quantity: "16g",
        image_front_url: "https://images.openfoodfacts.net/images/products/899/600/135/5046/front_en.7.400.jpg"
      },
      result: { id: "product_found", lc_name: "Product found", name: "Product found" },
      status: "success",
      warnings: []
    };

    const res = parseOpenFoodFactsProduct(userPayload, "8996001355046");
    expect(res).not.toBeNull();
    expect(res?.name).toBe("Superstar T");
    expect(res?.brand).toBe("Mayora");
    expect(res?.category).toBe("dapur");
    expect(res?.visualType).toBe("snack");
    expect(res?.unit).toBe("pcs");
    expect(res?.suggestedModalPrice).toBe(1500);
    expect(res?.suggestedSellPrice).toBe(2000);
    expect(res?.barcode).toBe("8996001355046");
    expect(res?.imageUrl).toBe("https://images.openfoodfacts.net/images/products/899/600/135/5046/front_en.7.400.jpg");
    expect(res?.rawQuantity).toBe("16g");
    expect(res?.source).toBe("Open Food Facts");
    expect(res?.categories).toBeDefined();
    expect(res?.categories).toContain("Snacks");
    expect(res?.categories).toContain("Wafers");
    expect(res?.categories).toContain("Sweet Snacks");
  });

  it("extractCleanCategoryTags membersihkan tag bahasa dan format teks dengan rapi", () => {
    const rawData = {
      categories_tags: [
        "en:snacks",
        "en:sweet-snacks",
        "en:wafers",
        "all-products",
        "en:categories-known",
      ],
    };
    const tags = extractCleanCategoryTags(rawData);
    expect(tags).toEqual(["Snacks", "Sweet Snacks", "Wafers"]);
    expect(tags).not.toContain("all-products");
    expect(tags).not.toContain("categories-known");

    // Mendukung categories string dipisah koma
    const rawFromString = {
      categories: "Makanan Ringan, Biskuit & Kue, Cokelat",
    };
    const tagsFromString = extractCleanCategoryTags(rawFromString);
    expect(tagsFromString).toContain("Makanan Ringan");
    expect(tagsFromString).toContain("Biskuit & Kue");
    expect(tagsFromString).toContain("Cokelat");
  });

  it("inferCategoryAndVisual memetakan kata kunci sembako ke kategori dan satuan yang tepat", () => {
    expect(inferCategoryAndVisual("Minyak Goreng Bimoli 2L").visualType).toBe("minyak");
    expect(inferCategoryAndVisual("Gas Elpiji 3kg").category).toBe("gas");
    expect(inferCategoryAndVisual("Telur Ayam Negeri").unit).toBe("kg");
    expect(inferCategoryAndVisual("Superstar Wafer Cokelat").visualType).toBe("snack");
    expect(inferCategoryAndVisual("Kopi Kapal Api Special Mix").visualType).toBe("minuman");
    expect(inferCategoryAndVisual("Sabun Lifebuoy Total 10").visualType).toBe("sabun");
    expect(inferCategoryAndVisual("Rokok Sampoerna Mild").visualType).toBe("rokok");
    expect(inferCategoryAndVisual("Tepung Terigu Segitiga Biru").visualType).toBe("tepung");
    expect(inferCategoryAndVisual("Aqua Galon 19L").visualType).toBe("air");
    expect(inferCategoryAndVisual("Sarden ABC Saus Tomat").visualType).toBe("kaleng");
  });
});
