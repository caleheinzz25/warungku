import { invoke } from "@tauri-apps/api/core";
import type { BtDevice, ReceiptData } from "./types";
import { buildEscPos } from "./escposEncoder";

// ── Platform detection ──────────────────────────────────────────────

export function isTauriDesktop(): boolean {
	return (
		typeof window !== "undefined" &&
		("__TAURI_INTERNALS__" in window || "__TAURI__" in window) &&
		!isAndroid()
	);
}

export function isAndroid(): boolean {
	return (
		typeof navigator !== "undefined" && /android/i.test(navigator.userAgent)
	);
}

export function isWebBluetoothAvailable(): boolean {
	return typeof navigator !== "undefined" && "bluetooth" in navigator;
}

// ── Module state (Web Bluetooth path) ───────────────────────────────

let _webDevice: BluetoothDevice | null = null;
let _webChar: BluetoothRemoteGATTCharacteristic | null = null;
let _connectedName: string | null = null;

const WEB_SERVICE_UUIDS = [
	"000018f0-0000-1000-8000-00805f9b34fb",
	"6e400001-b5a3-f393-e0a9-e50e24dcca9e",
	"e7810a71-73ae-499d-8c15-faa9aef0c3f2",
	"49535343-fe7d-4ae5-8fa9-9fafd205e455",
	"0000ff00-0000-1000-8000-00805f9b34fb",
	"0000ffe0-0000-1000-8000-00805f9b34fb",
];

const WEB_CHAR_UUIDS = [
	"00002af1-0000-1000-8000-00805f9b34fb",
	"6e400002-b5a3-f393-e0a9-e50e24dcca9e",
	"000018f1-0000-1000-8000-00805f9b34fb",
	"0000ff02-0000-1000-8000-00805f9b34fb",
	"0000ffe1-0000-1000-8000-00805f9b34fb",
];

// ── Public Connection API ───────────────────────────────────────────

export function getConnectedPrinterName(): string | null {
	return _connectedName;
}

/**
 * Scan for BLE printers.
 * - Desktop (Win/Linux): returns a list of devices to choose from (via Tauri/btleplug)
 * - Android/Web: returns empty list; connectPrinter opens the native picker
 */
export async function scanPrinters(): Promise<BtDevice[]> {
	if (isTauriDesktop()) {
		return await invoke<BtDevice[]>("bt_scan_printers");
	}
	return [];
}

/**
 * Pair a Bluetooth printer using a PIN code (defaults to "0000" or "1234").
 */
export async function pairPrinter(deviceId: string, pin: string = "0000"): Promise<void> {
	if (isTauriDesktop()) {
		await invoke("bt_pair_printer", {
			deviceId,
			pin,
		});
	}
}

/**
 * Connect to printer.
 * - Desktop: pass a deviceId from scanPrinters() result
 * - Android/Web: deviceId can be omitted — browser opens native BLE picker
 */
export async function connectPrinter(deviceId?: string): Promise<string> {
	if (isTauriDesktop()) {
		if (!deviceId) {
			throw new Error("Pilih printer dari daftar terlebih dahulu.");
		}
		const name = await invoke<string>("bt_connect_printer", {
			deviceId,
		});
		_connectedName = name;
		return name;
	}

	// Web Bluetooth path (Android + Web)
	if (!isWebBluetoothAvailable()) {
		throw new Error(
			"Bluetooth tidak tersedia. Di Linux gunakan versi Desktop (Tauri).",
		);
	}

	const bt = navigator.bluetooth as any;
	const device: BluetoothDevice = await bt.requestDevice({
		acceptAllDevices: true,
		optionalServices: WEB_SERVICE_UUIDS,
	});

	if (!device.gatt) throw new Error("Perangkat tidak mendukung GATT.");
	const server = await device.gatt.connect();

	let writeChar: BluetoothRemoteGATTCharacteristic | null = null;
	for (const svcUUID of WEB_SERVICE_UUIDS) {
		try {
			const service = await server.getPrimaryService(svcUUID);
			for (const cUUID of WEB_CHAR_UUIDS) {
				try {
					const c = await service.getCharacteristic(cUUID);
					if (c.properties.write || c.properties.writeWithoutResponse) {
						writeChar = c;
						break;
					}
				} catch {
					/* try next */
				}
			}
			if (!writeChar) {
				const chars = await service.getCharacteristics();
				for (const c of chars) {
					if (c.properties.write || c.properties.writeWithoutResponse) {
						writeChar = c;
						break;
					}
				}
			}
			if (writeChar) break;
		} catch {
			/* service not found */
		}
	}

	if (!writeChar) {
		device.gatt.disconnect();
		throw new Error(
			"Printer terhubung tapi tidak ada karakteristik tulis. Pastikan printer BLE ESC/POS.",
		);
	}

	_webDevice = device;
	_webChar = writeChar;
	device.addEventListener("gattserverdisconnected", () => {
		_webDevice = null;
		_webChar = null;
		_connectedName = null;
	});

	const name = device.name || "Printer BLE";
	_connectedName = name;
	return name;
}

/** Disconnect from printer */
export async function disconnectPrinter(): Promise<void> {
	if (isTauriDesktop()) {
		await invoke("bt_disconnect_printer");
	} else {
		_webDevice?.gatt?.disconnect();
		_webDevice = null;
		_webChar = null;
	}
	_connectedName = null;
}

/** Check connection status */
export async function isPrinterConnected(): Promise<boolean> {
	if (isTauriDesktop()) {
		return await invoke<boolean>("bt_is_connected");
	}
	return !!(_webDevice?.gatt?.connected && _webChar);
}

/**
 * Print receipt to the connected BLE thermal printer.
 */
export async function printReceiptBluetooth(
	receipt: ReceiptData,
): Promise<void> {
	const data = buildEscPos(receipt);

	if (isTauriDesktop()) {
		await invoke("bt_print_raw", { data: Array.from(data) });
		return;
	}

	// Web Bluetooth path
	if (!_webChar || !_webDevice?.gatt?.connected) {
		throw new Error(
			"Printer belum terhubung. Klik 'Hubungkan Printer' terlebih dahulu.",
		);
	}

	const CHUNK = 512;
	for (let i = 0; i < data.length; i += CHUNK) {
		const chunk = data.slice(i, i + CHUNK);
		if (_webChar.properties.writeWithoutResponse) {
			await _webChar.writeValueWithoutResponse(chunk);
		} else {
			await _webChar.writeValue(chunk);
		}
		if (i + CHUNK < data.length) {
			await new Promise((r) => setTimeout(r, 50));
		}
	}
}
