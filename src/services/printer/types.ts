export interface BtDevice {
	id: string;
	name: string;
}

export interface ReceiptItem {
	name: string;
	sku: string;
	price: number;
	quantity: number;
	unit?: string;
}

export interface ReceiptData {
	transactionId: string;
	date: string;
	cashier: string;
	paymentMethod: string;
	items: ReceiptItem[];
	subtotal: number;
	tax?: number;
	total: number;
	cashPaid: number;
	change: number;
	storeName?: string;
	storeAddress?: string;
	storePhone?: string;
	customerName?: string;
	notes?: string;
}

export type PrinterConnectionState = "disconnected" | "scanning" | "connected";

export interface PrintResult {
	success: boolean;
	method: "bluetooth" | "system";
	message?: string;
}
