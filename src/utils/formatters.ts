/**
 * Currency and Number Formatting Utilities
 */

export function formatRupiah(amount: number): string {
	return "Rp " + amount.toLocaleString("id-ID");
}

export function formatRupiahCompact(amount: number): string {
	if (amount >= 1_000_000) {
		const jt = (amount / 1_000_000).toFixed(1).replace(/\.0$/, "");
		return `Rp ${jt} jt`;
	}
	if (amount >= 1_000) {
		const rb = (amount / 1_000).toFixed(0);
		return `Rp ${rb} rb`;
	}
	return `Rp ${amount.toLocaleString("id-ID")}`;
}
