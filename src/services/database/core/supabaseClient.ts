import { invoke } from "@tauri-apps/api/core";
import { getLocalDevStore, saveLocalDevStore } from "./mockDevData";

// Detect if running in Tauri desktop/mobile shell
export const isTauri =
	typeof window !== "undefined" &&
	(window as any).__TAURI_INTERNALS__ !== undefined;

// Supabase Environment Configurations
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "";
export const SUPABASE_SCHEMA = import.meta.env.VITE_SUPABASE_SCHEMA || "warungku";

/**
 * Resolves schema-prefixed table name or defaults to SUPABASE_SCHEMA
 */
export function resolveTable(table: string): { schema: string; endpoint: string; fullName: string } {
	if (table.includes(".")) {
		const [schema, endpoint] = table.split(".", 2);
		return { schema, endpoint, fullName: table };
	}
	return { schema: SUPABASE_SCHEMA, endpoint: table, fullName: `${SUPABASE_SCHEMA}.${table}` };
}

/**
 * Robust UUID v4 generator with fallbacks
 */
export function generateUUID(): string {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
		return crypto.randomUUID();
	}
	return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
		const r = (Math.random() * 16) | 0;
		const v = c === "x" ? r : (r & 0x3) | 0x8;
		return v.toString(16);
	});
}

/**
 * Get active session JWT token from persistent storage
 */
export function getSessionToken(): string | null {
	try {
		if (
			typeof window !== "undefined" &&
			typeof localStorage !== "undefined" &&
			localStorage
		) {
			return (
				localStorage.getItem("warungku_session_token") ||
				localStorage.getItem("retailhub_session_token")
			);
		}
	} catch (err) {
		console.warn("localStorage is not available:", err);
	}
	return null;
}

export function getWebHeaders(_userToken?: string, schema: string = SUPABASE_SCHEMA): Record<string, string> {
	const headers: Record<string, string> = {
		apikey: SUPABASE_ANON_KEY,
		Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
		"Content-Type": "application/json",
	};
	if (schema && schema !== "public") {
		headers["Accept-Profile"] = schema;
		headers["Content-Profile"] = schema;
	}
	return headers;
}

// Convert a flat Record query into URL search parameters
export function buildQueryString(query?: Record<string, string>): string {
	if (!query || Object.keys(query).length === 0) return "";
	const params = new URLSearchParams(query);
	return `?${params.toString()}`;
}

/**
 * Filter local storage records according to PostgREST query parameters (e.g. toko_id: 'eq.XYZ')
 */
export function filterLocalRecords(records: any[], query?: Record<string, string>): any[] {
	if (!Array.isArray(records) || !query || Object.keys(query).length === 0) {
		return Array.isArray(records) ? records : [];
	}
	let result = [...records];
	for (const [key, filterVal] of Object.entries(query)) {
		if (!filterVal || key === "order" || key === "limit" || key === "offset" || key === "select") {
			continue;
		}
		if (typeof filterVal === "string") {
			if (filterVal.startsWith("eq.")) {
				const expected = filterVal.slice(3);
				result = result.filter((r) => String(r[key] ?? "") === expected);
			} else if (filterVal.startsWith("neq.")) {
				const unexpected = filterVal.slice(4);
				result = result.filter((r) => String(r[key] ?? "") !== unexpected);
			} else if (filterVal.startsWith("in.(")) {
				const values = filterVal.slice(4, -1).split(",").map((v) => v.trim());
				result = result.filter((r) => values.includes(String(r[key] ?? "")));
			}
		}
	}
	return result;
}

/**
 * Merge newly fetched records into local storage by ID so stores don't overwrite each other
 */
export function mergeIntoLocalDevStore(table: string, freshRecords: any[]) {
	if (!Array.isArray(freshRecords)) return;
	const current = getLocalDevStore(table);
	const map = new Map<string, any>();
	for (const item of current) {
		if (item.id) map.set(item.id, item);
	}
	for (const item of freshRecords) {
		if (item.id) map.set(item.id, item);
	}
	saveLocalDevStore(table, Array.from(map.values()));
}

// ── Generic Data Access (Tauri Rust / Supabase PostgREST) ────────────

export async function selectData<T = any>(
	table: string,
	query?: Record<string, string>,
	userToken?: string,
): Promise<T> {
	const { schema, endpoint, fullName } = resolveTable(table);
	if (isTauri) {
		try {
			const res = await invoke<T>("supabase_select", {
				table: fullName,
				query: query || null,
				userToken: userToken || getSessionToken() || null,
			});
			if (Array.isArray(res)) {
				mergeIntoLocalDevStore(endpoint, res);
			}
			return res;
		} catch (tauriErr) {
			console.warn(`[selectData] Tauri invoke failed for ${fullName}, using mock fallback:`, tauriErr);
			return filterLocalRecords(getLocalDevStore(endpoint), query) as unknown as T;
		}
	} else {
		try {
			if (!SUPABASE_URL) {
				return filterLocalRecords(getLocalDevStore(endpoint), query) as unknown as T;
			}
			const qs = buildQueryString(query);
			const res = await fetch(`${SUPABASE_URL}/rest/v1/${endpoint}${qs}`, {
				method: "GET",
				headers: getWebHeaders(userToken, schema),
			});
			if (!res.ok) {
				throw new Error(await res.text().catch(() => "Fetch failed"));
			}
			const data = (await res.json()) as Promise<T>;
			if (Array.isArray(data)) {
				mergeIntoLocalDevStore(endpoint, data);
			}
			return data;
		} catch (webErr) {
			console.warn(`[selectData] Web fetch failed for ${fullName}, using mock fallback:`, webErr);
			return filterLocalRecords(getLocalDevStore(endpoint), query) as unknown as T;
		}
	}
}

export async function insertData<T = any>(
	table: string,
	body: any,
	userToken?: string,
): Promise<T> {
	const { schema, endpoint, fullName } = resolveTable(table);
	if (isTauri) {
		try {
			return await invoke<T>("supabase_insert", {
				table: fullName,
				body,
				userToken: userToken || getSessionToken() || null,
			});
		} catch (e) {
			console.warn(`[insertData] Tauri invoke failed for ${fullName}, saving locally:`, e);
			const list = getLocalDevStore(endpoint);
			const item = { id: body.id || generateUUID(), ...body, created_at: new Date().toISOString() };
			list.push(item);
			saveLocalDevStore(endpoint, list);
			return [item] as unknown as T;
		}
	} else {
		try {
			if (!SUPABASE_URL) {
				const list = getLocalDevStore(endpoint);
				const item = { id: body.id || generateUUID(), ...body, created_at: new Date().toISOString() };
				list.push(item);
				saveLocalDevStore(endpoint, list);
				return [item] as unknown as T;
			}
			const res = await fetch(`${SUPABASE_URL}/rest/v1/${endpoint}`, {
				method: "POST",
				headers: {
					...getWebHeaders(userToken, schema),
					Prefer: "return=representation",
				},
				body: JSON.stringify(body),
			});
			if (!res.ok) throw new Error(await res.text());
			return res.json() as Promise<T>;
		} catch (e) {
			console.warn(`[insertData] Web fetch failed for ${fullName}, saving locally:`, e);
			const list = getLocalDevStore(endpoint);
			const item = { id: body.id || generateUUID(), ...body, created_at: new Date().toISOString() };
			list.push(item);
			saveLocalDevStore(endpoint, list);
			return [item] as unknown as T;
		}
	}
}

export async function updateData<T = any>(
	table: string,
	query: Record<string, string>,
	body: any,
	userToken?: string,
): Promise<T> {
	const { schema, endpoint, fullName } = resolveTable(table);
	if (isTauri) {
		try {
			return await invoke<T>("supabase_update", {
				table: fullName,
				query,
				body,
				userToken: userToken || getSessionToken() || null,
			});
		} catch (e) {
			console.warn(`[updateData] Tauri invoke failed for ${fullName}, updating locally:`, e);
			const list = getLocalDevStore(endpoint);
			const idMatch = query.id?.replace(/^eq\./, "");
			const updated = list.map((item) => {
				if (idMatch && item.id !== idMatch) return item;
				return { ...item, ...body };
			});
			saveLocalDevStore(endpoint, updated);
			return updated as unknown as T;
		}
	} else {
		try {
			if (!SUPABASE_URL) {
				const list = getLocalDevStore(endpoint);
				const idMatch = query.id?.replace(/^eq\./, "");
				const updated = list.map((item) => {
					if (idMatch && item.id !== idMatch) return item;
					return { ...item, ...body };
				});
				saveLocalDevStore(endpoint, updated);
				return updated as unknown as T;
			}
			const qs = buildQueryString(query);
			const res = await fetch(`${SUPABASE_URL}/rest/v1/${endpoint}${qs}`, {
				method: "PATCH",
				headers: {
					...getWebHeaders(userToken, schema),
					Prefer: "return=representation",
				},
				body: JSON.stringify(body),
			});
			if (!res.ok) throw new Error(await res.text());
			return res.json() as Promise<T>;
		} catch (e) {
			console.warn(`[updateData] Web fetch failed for ${fullName}, updating locally:`, e);
			const list = getLocalDevStore(endpoint);
			const idMatch = query.id?.replace(/^eq\./, "");
			const updated = list.map((item) => {
				if (idMatch && item.id !== idMatch) return item;
				return { ...item, ...body };
			});
			saveLocalDevStore(endpoint, updated);
			return updated as unknown as T;
		}
	}
}

export async function deleteData<T = any>(
	table: string,
	query: Record<string, string>,
	userToken?: string,
): Promise<T> {
	const { schema, endpoint, fullName } = resolveTable(table);
	if (isTauri) {
		try {
			return await invoke<T>("supabase_delete", {
				table: fullName,
				query,
				userToken: userToken || getSessionToken() || null,
			});
		} catch (e) {
			console.warn(`[deleteData] Tauri invoke failed for ${fullName}, deleting locally:`, e);
			const idMatch = query.id?.replace(/^eq\./, "");
			if (idMatch) {
				const list = getLocalDevStore(endpoint);
				saveLocalDevStore(endpoint, list.filter((item) => item.id !== idMatch));
			}
			return [] as unknown as T;
		}
	} else {
		try {
			if (!SUPABASE_URL) {
				const idMatch = query.id?.replace(/^eq\./, "");
				if (idMatch) {
					const list = getLocalDevStore(endpoint);
					saveLocalDevStore(endpoint, list.filter((item) => item.id !== idMatch));
				}
				return [] as unknown as T;
			}
			const qs = buildQueryString(query);
			const res = await fetch(`${SUPABASE_URL}/rest/v1/${endpoint}${qs}`, {
				method: "DELETE",
				headers: {
					...getWebHeaders(userToken, schema),
					Prefer: "return=representation",
				},
			});
			if (!res.ok) throw new Error(await res.text());
			return res.json() as Promise<T>;
		} catch (e) {
			console.warn(`[deleteData] Web fetch failed for ${fullName}, deleting locally:`, e);
			const idMatch = query.id?.replace(/^eq\./, "");
			if (idMatch) {
				const list = getLocalDevStore(endpoint);
				saveLocalDevStore(endpoint, list.filter((item) => item.id !== idMatch));
			}
			return [] as unknown as T;
		}
	}
}

export async function callRpc<T = any>(
	functionName: string,
	params: Record<string, any>,
	userToken?: string,
): Promise<T> {
	const { schema, endpoint, fullName } = resolveTable(functionName);
	if (isTauri) {
		return invoke<T>("supabase_rpc", {
			functionName: fullName,
			params,
			userToken: userToken || getSessionToken() || null,
		});
	} else {
		const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${endpoint}`, {
			method: "POST",
			headers: {
				...getWebHeaders(userToken, schema),
				"Content-Type": "application/json",
			},
			body: JSON.stringify(params),
		});
		if (!res.ok) throw new Error(await res.text());
		return res.json() as Promise<T>;
	}
}
