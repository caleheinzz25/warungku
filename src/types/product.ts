export type VisualType =
  | "beras"
  | "minyak"
  | "telur"
  | "gula"
  | "indomie"
  | "gas"
  | "snack"
  | "minuman"
  | "sabun"
  | "rokok"
  | "tepung"
  | "bumbu"
  | "obat"
  | "kaleng"
  | "roti"
  | "air"
  | "custom";
export type ProductCategory = "pokok" | "minuman" | "dapur" | "beras" | "mie" | "gas";

export interface SembakoItem {
  id: string;
  name: string;
  unitPrice: number;
  unit: string;
  qty: number;
  iconType: "rice" | "oil" | "egg" | "sugar" | "soap" | "custom";
  subtitle?: string;
  category?: "pokok" | "minuman" | "dapur";
  stock?: number;
  imageUrl?: string;
}

export interface InventoryProduct {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  modalPrice: number;
  sellPrice: number;
  stock: number;
  minSafeStock: number;
  unit: string;
  stepSize: number;
  category: "beras" | "dapur" | "mie" | "gas";
  categories?: string[];
  supplierName: string;
  visualType: VisualType;
  imageUrl?: string;
}
