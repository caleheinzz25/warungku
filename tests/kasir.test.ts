import { describe, it, expect, beforeEach } from "bun:test";
import "./setup";
import { resetTestStorage } from "./setup";
import { useKasbonStore, warungStore } from "../src/store/kasbonStore";
import { mapDbSaleToKasirSale } from "../src/services/database/mappers/storeMappers";
import type { SembakoItem } from "../src/types";

describe("Fitur 5: Kasir POS, Checkout & Transaksi Penjualan (POS System)", () => {
  beforeEach(() => {
    resetTestStorage();
    warungStore.setState((prev) => ({
      ...prev,
      kasirSales: [],
      catalog: [
        {
          id: "prod-beras",
          name: "Beras Ramos 5kg",
          unitPrice: 70000,
          unit: "sak",
          iconType: "rice",
          category: "pokok",
          stock: 25,
        },
        {
          id: "prod-minyak",
          name: "Minyakita 2L",
          unitPrice: 32000,
          unit: "pouch",
          iconType: "oil",
          category: "dapur",
          stock: 10,
        },
      ],
    }));
  });

  it("berhasil memproses transaksi kasir tunai dengan kembalian yang tepat", () => {
    const { addKasirSale, kasirSales } = useKasbonStore();

    const items: SembakoItem[] = [
      {
        id: "prod-beras",
        name: "Beras Ramos 5kg",
        unitPrice: 70000,
        unit: "sak",
        iconType: "rice",
        category: "pokok",
        stock: 25,
        qty: 1,
      },
      {
        id: "prod-minyak",
        name: "Minyakita 2L",
        unitPrice: 32000,
        unit: "pouch",
        iconType: "oil",
        category: "dapur",
        stock: 10,
        qty: 1,
      },
    ];

    const total = 70000 + 32000; // 102.000
    const bayarTunai = 150000;
    const kembalian = bayarTunai - total; // 48.000

    const sale = addKasirSale({
      customerName: "Pembeli Tunai",
      totalBelanja: total,
      method: "tunai",
      cashReceived: bayarTunai,
      changeAmount: kembalian,
      items,
    });

    expect(sale.id).toBeDefined();
    expect(sale.invoiceNo).toMatch(/^#(WB|TX)-/);
    expect(sale.totalBelanja).toBe(102000);
    expect(sale.cashReceived).toBe(150000);
    expect(sale.changeAmount).toBe(48000);
    expect(sale.method).toBe("tunai");

    // Riwayat kasir sales bertambah
    const list = kasirSales();
    expect(list.length).toBe(1);
    expect(list[0].id).toBe(sale.id);

    // Stok catalog berkurang otomatis
    const beras = warungStore.state.catalog.find((c) => c.id === "prod-beras");
    expect(beras?.stock).toBe(24); // 25 - 1
    const minyak = warungStore.state.catalog.find((c) => c.id === "prod-minyak");
    expect(minyak?.stock).toBe(9); // 10 - 1
  });

  it("berhasil memproses transaksi QRIS dengan kembalian nol", () => {
    const { addKasirSale, kasirSales } = useKasbonStore();

    const items: SembakoItem[] = [
      {
        id: "prod-minyak",
        name: "Minyakita 2L",
        unitPrice: 32000,
        unit: "pouch",
        iconType: "oil",
        category: "dapur",
        stock: 10,
        qty: 2,
      },
    ];

    const total = 64000;

    const sale = addKasirSale({
      customerName: "Pelanggan Scan QRIS",
      totalBelanja: total,
      method: "qris",
      cashReceived: total,
      changeAmount: 0,
      items,
    });

    expect(sale.method).toBe("qris");
    expect(sale.changeAmount).toBe(0);
    expect(kasirSales().length).toBe(1);
  });

  it("mapDbSaleToKasirSale memetakan record transaksi database menjadi format nota kasir", () => {
    const rawSale = {
      id: "sale-uuid-1",
      invoice_number: "#WB-102938",
      created_at: "2026-11-23T10:00:00Z",
      customer_name: "Ibu Nurul",
      payment_method: "tunai",
      total_price: 50000,
      cash_received: 100000,
      change_returned: 50000,
      items: [
        {
          id: "item-1",
          name: "Beras",
          unitPrice: 50000,
          qty: 1,
        },
      ],
    };

    const mapped = mapDbSaleToKasirSale(rawSale);
    expect(mapped.id).toBe("sale-uuid-1");
    expect(mapped.invoiceNo).toBe("#WB-102938");
    expect(mapped.customerName).toBe("Ibu Nurul");
    expect(mapped.method).toBe("tunai");
    expect(mapped.totalBelanja).toBe(50000);
    expect(mapped.cashReceived).toBe(100000);
    expect(mapped.changeAmount).toBe(50000);
  });
});
