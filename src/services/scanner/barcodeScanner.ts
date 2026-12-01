import {
	checkPermissions,
	requestPermissions,
	scan,
	openAppSettings,
} from "@tauri-apps/plugin-barcode-scanner";

/**
 * Checks if the application is running inside a Tauri container on Android.
 */
export function isAndroidMobile(): boolean {
	if (typeof window === "undefined") return false;
	const isTauri =
		(window as Window & { __TAURI_INTERNALS__?: unknown })
			.__TAURI_INTERNALS__ !== undefined;
	const isAndroid = navigator.userAgent.toLowerCase().includes("android");
	return isTauri && isAndroid;
}

export { openAppSettings };

/**
 * Attempts to scan a barcode using the camera if running on Android.
 * Returns the scanned content string, or null if the scan is cancelled,
 * permissions are denied, or not running in Android mobile mode.
 */
export async function scanBarcode(options?: {
	onPermissionDenied?: () => void;
}): Promise<string | null> {
	if (!isAndroidMobile()) {
		console.log(
			"[Scanner] Not running on Android mobile. Falling back to simulation/manual input.",
		);
		return null;
	}

	try {
		// Check current camera permissions first
		let permission = await checkPermissions();
		console.log("[Scanner] Current camera permission state:", permission);

		if (permission !== "granted") {
			permission = await requestPermissions();
			console.log("[Scanner] Requested camera permission state:", permission);
		}

		if (permission === "granted") {
			console.log("[Scanner] Starting camera scan...");
			// Native camera viewfinder opens in full screen
			const result = await scan({
				cameraDirection: "back",
			});
			console.log("[Scanner] Scan successful:", result);
			return result.content || null;
		}

		console.warn("[Scanner] Camera permission not granted:", permission);
		if (options?.onPermissionDenied) {
			options.onPermissionDenied();
		}
		return null;
	} catch (error: any) {
		const errStr = String(error?.message || error || "").toLowerCase();
		if (errStr.includes("cancel") || errStr.includes("cancelled")) {
			console.log("[Scanner] Barcode scan cancelled by user.");
			return null;
		}
		console.error("[Scanner] Error during barcode scanning:", error);
		return null;
	}
}
