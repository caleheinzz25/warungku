import { describe, it, expect, beforeEach } from "bun:test";
import "./setup";
import { resetTestStorage } from "./setup";
import { useKasbonStore, warungStore } from "../src/store/kasbonStore";
import { buildCustomersWithRelations } from "../src/services/database/mappers/storeMappers";
import type { CustomerKasbon } from "../src/types";

describe("Fitur 4: Buku Kasbon, Cicilan & Pelunasan (Kasbon Management)", () => {
  beforeEach(() => {
    resetTestStorage();
    warungStore.setState((prev) => ({
      ...prev,
      customers: [],
      selectedCustomerId: "",
    }));
  });

  it("berhasil menambahkan pelanggan baru ke buku kasbon", () => {
    const { addCustomer, customers } = useKasbonStore();

    addCustomer({
      name: "Ibu Hartono",
      phone: "081234567890",
      rtBlok: "RT 05 / Blok D",
      activeKasbon: 150000,
      totalInitialKasbon: 150000,
      dueDate: "25 Nov 2026",
      note: "Hutang belanja beras dan minyak",
    });

    const list = customers();
    expect(list.length).toBe(1);
    expect(list[0].name).toBe("Ibu Hartono");
    expect(list[0].activeKasbon).toBe(150000);
    expect(list[0].totalInitialKasbon).toBe(150000);
    expect(list[0].paidCicilan).toBe(0);
  });

  it("pembayaran cicilan sebagian mengurangi activeKasbon dan menambah paidCicilan", () => {
    const { addCustomer, payKasbon, customers } = useKasbonStore();

    addCustomer({
      name: "Pak RT Slamet",
      phone: "085678901234",
      rtBlok: "RT 01",
      activeKasbon: 200000,
      totalInitialKasbon: 200000,
      dueDate: "30 Nov 2026",
    });

    const custId = customers()[0].id;

    // Bayar cicilan sebesar 75.000 tunai
    payKasbon(custId, 75000, "tunai");

    const updated = customers().find((c) => c.id === custId);
    expect(updated?.activeKasbon).toBe(125000); // 200.000 - 75.000
    expect(updated?.paidCicilan).toBe(75000);
    expect(updated?.cicilanHistory.length).toBe(2); // 1 cicilan awal + 1 cicilan baru
    expect(updated?.cicilanHistory[0].amount).toBe(75000);
    expect(updated?.cicilanHistory[0].methodBadgeType).toBe("tunai");
  });

  it("pembayaran lunas mengubah status kasbon menjadi 'lunas'", () => {
    const { addCustomer, payKasbon, customers } = useKasbonStore();

    addCustomer({
      name: "Mbak Yanti",
      phone: "087788990011",
      rtBlok: "Blok C2",
      activeKasbon: 100000,
      totalInitialKasbon: 100000,
      dueDate: "28 Nov 2026",
    });

    const custId = customers()[0].id;

    // Bayar lunas sebesar 100.000 via QRIS
    payKasbon(custId, 100000, "qris");

    const updated = customers().find((c) => c.id === custId);
    expect(updated?.activeKasbon).toBe(0);
    expect(updated?.paidCicilan).toBe(100000);
    expect(updated?.dueStatus).toBe("lunas");
    expect(updated?.dueBadgeText).toBe("Lunas");
  });

  it("kalkulasi totalPiutang dan overdueCount berfungsi dengan tepat", () => {
    const { totalPiutang, overdueCount } = useKasbonStore();

    const sampleCustomers: CustomerKasbon[] = [
      {
        id: "c1",
        name: "Cust A",
        initials: "CA",
        addressLabel: "RT 01",
        isLangganan: true,
        activeKasbon: 100000,
        totalInitialKasbon: 100000,
        paidCicilan: 0,
        lastCicilLabel: "-",
        dueStatus: "aman",
        dueBadgeText: "Aman",
        dueBadgeType: "neutral",
        borderAccent: "emerald",
        dueDate: "30 Nov",
        dueLimitDate: "30 Nov",
        txCode: "#KB-01",
        txCreatedDateTime: "Hari ini",
        txCashierName: "Kasir",
        txDateLabel: "Hari ini",
        txRightLabel: "Belanja",
        txRightColor: "green",
        txIconType: "bag",
        itemsSummary: "Beras",
        rincianItems: [],
        cicilanHistory: [],
        amountLabel: "Total",
        amountColor: "dark",
        avatarBg: "#fff",
        avatarText: "#000",
        lastUpdated: "Hari ini",
      },
      {
        id: "c2",
        name: "Cust B",
        initials: "CB",
        addressLabel: "RT 02",
        isLangganan: true,
        activeKasbon: 50000,
        totalInitialKasbon: 50000,
        paidCicilan: 0,
        lastCicilLabel: "-",
        dueStatus: "lewat",
        dueBadgeText: "Lewat 2 hari",
        dueBadgeType: "danger",
        borderAccent: "danger",
        dueDate: "10 Nov",
        dueLimitDate: "10 Nov",
        txCode: "#KB-02",
        txCreatedDateTime: "Hari ini",
        txCashierName: "Kasir",
        txDateLabel: "Hari ini",
        txRightLabel: "Belanja",
        txRightColor: "green",
        txIconType: "bag",
        itemsSummary: "Minyak",
        rincianItems: [],
        cicilanHistory: [],
        amountLabel: "Total",
        amountColor: "dark",
        avatarBg: "#fff",
        avatarText: "#000",
        lastUpdated: "Hari ini",
      },
    ];

    warungStore.setState((prev) => ({
      ...prev,
      customers: sampleCustomers,
    }));

    expect(totalPiutang()).toBe(150000);
    expect(overdueCount()).toBe(1);
  });

  it("buildCustomersWithRelations menghubungkan relasi pelanggan dengan kasbon_transaksi dan kasbon_cicilan", () => {
    const rawPelanggan = [
      {
        id: "cust-rel-1",
        name: "Bapak Herman",
        active_kasbon: 50000,
        total_initial_kasbon: 100000,
        paid_cicilan: 50000,
        due_status: "aman",
        due_date: "1 Des 2026",
      },
    ];

    const rawKasbonTx = [
      {
        id: "tx-1",
        pelanggan_id: "cust-rel-1",
        date: "20 Nov 2026",
        total_belanja: 100000,
        items: [{ id: "item-1", name: "Beras 5kg", qty: 1 }],
      },
    ];

    const rawCicilan = [
      {
        id: "cicil-1",
        pelanggan_id: "cust-rel-1",
        amount: 50000,
        method_label: "Tunai Kasir",
        date_time: "21 Nov 2026",
      },
    ];

    const built = buildCustomersWithRelations(rawPelanggan, rawKasbonTx, rawCicilan);
    expect(built.length).toBe(1);
    expect(built[0].name).toBe("Bapak Herman");
    expect(built[0].rincianItems.length).toBe(1);
    expect(built[0].cicilanHistory.length).toBe(1);
    expect(built[0].cicilanHistory[0].amount).toBe(50000);
  });
});
