import type { ReceiptData } from "./types";

const ESC = 0x1b;
const GS = 0x1d;
const LF = 0x0a;
const enc = new TextEncoder();

function pushBytes(buf: number[], ...bytes: number[]) {
	buf.push(...bytes);
}

function pushText(buf: number[], text: string) {
	for (const b of enc.encode(text)) buf.push(b);
}

function formatRp(n: number): string {
	return `Rp${n.toLocaleString("id-ID")}`;
}

/**
 * Build ESC/POS byte stream for 58mm thermal printer (default 32-char width).
 * Compatible with common 58mm / 80mm ESC/POS thermal printers.
 */
export function buildEscPos(r: ReceiptData, width = 32): Uint8Array {
	const buf: number[] = [];
	const LINE = "-".repeat(width);
	const DLINE = "=".repeat(width);

	const storeTitle = (r.storeName || "WARUNG BERKAH SEMBAKO").toUpperCase();
	const storeSub = r.storeAddress || "Toko Sembako & Bahan Pokok";

	// ── Initialize ──────────────────────────────────────────────────────
	pushBytes(buf, ESC, 0x40); // ESC @ — reset printer

	// ── Header (centered) ───────────────────────────────────────────────
	pushBytes(buf, ESC, 0x61, 0x01); // center align
	pushBytes(buf, ESC, 0x21, 0x30); // bold + double size
	pushText(buf, `${storeTitle}\n`);
	pushBytes(buf, ESC, 0x21, 0x00); // back to normal
	pushText(buf, `${storeSub}\n`);
	if (r.storePhone) {
		pushText(buf, `Telp: ${r.storePhone}\n`);
	}
	pushText(buf, `${DLINE}\n`);

	// ── Transaction info (left) ─────────────────────────────────────────
	pushBytes(buf, ESC, 0x61, 0x00); // left align
	pushText(buf, `NO   : ${r.transactionId}\n`);
	pushText(buf, `TGL  : ${r.date}\n`);
	pushText(buf, `KASIR: ${r.cashier}\n`);
	if (r.customerName && r.customerName !== "Pembeli Umum") {
		pushText(buf, `PLG  : ${r.customerName}\n`);
	}
	pushText(buf, `${LINE}\n`);

	// ── Items ────────────────────────────────────────────────────────────
	for (const item of r.items) {
		// Item name (truncate if too long)
		const name =
			item.name.length > width ? item.name.slice(0, width - 1) : item.name;
		pushText(buf, `${name}\n`);

		// Qty × price → total (right-aligned)
		const unitStr = item.unit ? ` ${item.unit}` : "";
		const left = `  ${item.quantity}${unitStr} x ${formatRp(item.price)}`;
		const right = formatRp(item.price * item.quantity);
		const spaces = Math.max(1, width - left.length - right.length);
		pushText(buf, `${left}${" ".repeat(spaces)}${right}\n`);
	}

	pushText(buf, `${LINE}\n`);

	// ── Totals ────────────────────────────────────────────────────────────
	function twoCol(label: string, value: string) {
		const sp = Math.max(1, width - label.length - value.length);
		pushText(buf, `${label}${" ".repeat(sp)}${value}\n`);
	}

	twoCol("Subtotal", formatRp(r.subtotal));
	if (r.tax && r.tax > 0) {
		twoCol("PPN", formatRp(r.tax));
	}
	pushText(buf, `${LINE}\n`);

	// TOTAL — bold
	pushBytes(buf, ESC, 0x21, 0x08);
	twoCol("TOTAL BAYAR", formatRp(r.total));
	pushBytes(buf, ESC, 0x21, 0x00);

	twoCol("Bayar", formatRp(r.cashPaid));
	twoCol("Kembali", formatRp(r.change));
	twoCol("Metode", r.paymentMethod.toUpperCase());

	if (r.notes) {
		pushText(buf, `${LINE}\n`);
		pushText(buf, `Catatan: ${r.notes}\n`);
	}

	// ── Footer (centered) ─────────────────────────────────────────────────
	pushText(buf, `${DLINE}\n`);
	pushBytes(buf, ESC, 0x61, 0x01); // center
	pushText(buf, "Terima kasih atas kunjungan Anda!\n");
	pushText(buf, "** Warungku POS **\n");

	// Feed + partial cut
	pushBytes(buf, LF, LF, LF, LF);
	pushBytes(buf, GS, 0x56, 0x41, 0x00); // GS V A — partial cut

	return new Uint8Array(buf);
}
