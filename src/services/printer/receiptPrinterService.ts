import type { ReceiptData, PrintResult } from "./types";
import { isPrinterConnected, printReceiptBluetooth } from "./bluetoothPrinterService";

/**
 * Print receipt using thermal printer.
 * If Bluetooth printer is connected, sends raw ESC/POS bytes.
 * If not connected or Bluetooth print fails, falls back gracefully to system print dialog.
 */
export async function printReceiptThermal(
	receipt: ReceiptData,
): Promise<PrintResult> {
	const connected = await isPrinterConnected();
	if (connected) {
		try {
			await printReceiptBluetooth(receipt);
			return { success: true, method: "bluetooth" };
		} catch (err: any) {
			console.warn("[Printer] Bluetooth print error, falling back to system print:", err);
		}
	}

	// Fallback to system print dialog (triggers window.print)
	if (typeof window !== "undefined") {
		window.print();
		return { success: true, method: "system" };
	}

	return { success: false, method: "system", message: "Gagal mencetak struk." };
}
