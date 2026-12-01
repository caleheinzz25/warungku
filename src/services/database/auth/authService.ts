import { invoke } from "@tauri-apps/api/core";
import {
	isTauri,
	getWebHeaders,
	selectData,
	insertData,
	updateData,
	generateUUID,
} from "../core/supabaseClient";
import { isOwnerAccess, type ActiveUser, type UserRole } from "../../../types/user";
import { recordActivity } from "../activity/activityService";

export type { ActiveUser, UserRole };

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

// ── Low-Level Supabase Auth ──────────────────────────────────────────

export async function authSignUp(
	email: string,
	password: string,
): Promise<any> {
	if (isTauri) {
		return invoke<any>("supabase_auth_sign_up", { email, password });
	} else {
		const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
			method: "POST",
			headers: getWebHeaders(),
			body: JSON.stringify({ email, password }),
		});
		if (!res.ok) throw new Error(await res.text());
		return res.json();
	}
}

export async function authSignIn(
	email: string,
	password: string,
): Promise<any> {
	if (isTauri) {
		return invoke<any>("supabase_auth_sign_in", { email, password });
	} else {
		const res = await fetch(
			`${SUPABASE_URL}/auth/v1/token?grant_type=password`,
			{
				method: "POST",
				headers: getWebHeaders(),
				body: JSON.stringify({ email, password }),
			},
		);
		if (!res.ok) throw new Error(await res.text());
		return res.json();
	}
}

// ── Session Management ──────────────────────────────────────────────

export function getSessionUser(): ActiveUser | null {
	try {
		if (
			typeof window === "undefined" ||
			typeof localStorage === "undefined" ||
			!localStorage
		) {
			return null;
		}
		const data =
			localStorage.getItem("warungku_session") ||
			localStorage.getItem("retailhub_session");
		if (!data) return null;
		const parsed = JSON.parse(data);
		if (parsed && parsed.role) {
			parsed.role = (parsed.role as string).toLowerCase() as UserRole;
		}
		return parsed;
	} catch (err) {
		console.warn("localStorage is not available:", err);
		return null;
	}
}

export async function setSessionUser(user: ActiveUser): Promise<void> {
	try {
		if (
			typeof window !== "undefined" &&
			typeof localStorage !== "undefined" &&
			localStorage
		) {
			localStorage.setItem("warungku_session", JSON.stringify(user));
			localStorage.setItem("retailhub_session", JSON.stringify(user));

			if (isTauri) {
				try {
					const token = await invoke<string>("generate_user_jwt", {
						id: user.id,
						role: user.role,
						username: user.username,
						fullname: user.fullname,
						tokoId: user.toko_id || "",
						tokoName: user.toko_name || "",
						email: user.email || null,
					});
					localStorage.setItem("warungku_session_token", token);
				} catch (jwtErr) {
					console.warn("[setSessionUser] JWT generation fallback:", jwtErr);
					const payload = {
						sub: user.id,
						role: "authenticated",
						user_role: user.role,
						username: user.username,
						fullname: user.fullname,
						toko_id: user.toko_id || "",
						toko_name: user.toko_name || "",
						email: user.email || "",
						phone: user.phone || "",
						shift: user.shift || "",
						language: user.language || "id",
						exp: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60,
					};
					const fallbackToken = `eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.${btoa(JSON.stringify(payload))}.`;
					localStorage.setItem("warungku_session_token", fallbackToken);
				}
			}
		}
	} catch (err) {
		console.error("[setSessionUser] Failed to persist session:", err);
	}
}

export function clearSessionUser() {
	try {
		if (
			typeof window !== "undefined" &&
			typeof localStorage !== "undefined" &&
			localStorage
		) {
			localStorage.removeItem("warungku_session");
			localStorage.removeItem("warungku_session_token");
			localStorage.removeItem("retailhub_session");
			localStorage.removeItem("retailhub_session_token");
		}
	} catch (err) {
		console.warn("localStorage.removeItem failed:", err);
	}
}

export async function verifySession(): Promise<ActiveUser | null> {
	try {
		if (
			typeof window === "undefined" ||
			typeof localStorage === "undefined" ||
			!localStorage
		) {
			return null;
		}

		const token =
			localStorage.getItem("warungku_session_token") ||
			localStorage.getItem("retailhub_session_token");
		if (!token) return null;

		const parts = token.split(".");
		if (parts.length !== 3) throw new Error("Invalid token format");

		let base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
		while (base64.length % 4) {
			base64 += "=";
		}

		const claims = JSON.parse(atob(base64));
		if (claims.exp && Date.now() / 1000 > claims.exp) {
			throw new Error("Token expired");
		}

		let existingUser: ActiveUser | null = null;
		try {
			const raw =
				localStorage.getItem("warungku_session") ||
				localStorage.getItem("retailhub_session");
			if (raw) existingUser = JSON.parse(raw);
		} catch {}

		const verifiedUser: ActiveUser = {
			id: claims.sub,
			role: ((claims.user_role || claims.role) as string)?.toLowerCase() as UserRole,
			username: claims.username,
			fullname: claims.fullname || claims.username,
			toko_id: claims.toko_id,
			toko_name: claims.toko_name,
			email: claims.email || existingUser?.email,
			phone: claims.phone || existingUser?.phone,
			shift: claims.shift || existingUser?.shift,
			language: claims.language || existingUser?.language || "id",
		};

		localStorage.setItem("warungku_session", JSON.stringify(verifiedUser));
		return verifiedUser;
	} catch (err) {
		console.warn("Session verification failed:", err);
		clearSessionUser();
		return null;
	}
}

// ── Default Admin Provisioning ──────────────────────────────────────

const DEFAULT_ADMIN_ID = "00000000-0000-4000-8000-000000000001";
const DEFAULT_ADMIN_USERNAME = "caleheinzz";
const DEFAULT_ADMIN_PASSWORD = "maquia2504";

/**
 * Memastikan akun admin bawaan (caleheinzz) tersedia di database / penyimpanan lokal
 */
export async function ensureDefaultAdminAccount(): Promise<void> {
	try {
		const existing = await selectData<any[]>("users", {
			username: `eq.${DEFAULT_ADMIN_USERNAME}`,
		});
		if (Array.isArray(existing) && existing.length > 0) {
			const row = existing[0];
			if (row.role !== "admin" || row.password !== DEFAULT_ADMIN_PASSWORD) {
				await updateData(
					"users",
					{ id: `eq.${row.id}` },
					{ role: "admin", password: DEFAULT_ADMIN_PASSWORD },
				);
			}
			return;
		}

		await insertData("users", {
			id: DEFAULT_ADMIN_ID,
			username: DEFAULT_ADMIN_USERNAME,
			fullname: DEFAULT_ADMIN_USERNAME,
			password: DEFAULT_ADMIN_PASSWORD,
			role: "admin",
			shift: "Full Time",
			phone: "-",
		});
	} catch (err) {
		console.warn("[ensureDefaultAdminAccount] Failed:", err);
	}
}

// ── Application User Actions ────────────────────────────────────────

/**
 * Otentikasi login pengguna dengan username, email, atau nomor HP dan password
 */
export async function loginUser(
	username: string,
	password: string,
	options?: { skipSession?: boolean },
): Promise<{ success: boolean; user?: ActiveUser; message?: string }> {
	try {
		const cleanUser = username.trim().toLowerCase();
		if (!cleanUser || !password) {
			return { success: false, message: "Username, email, atau nomor HP dan kata sandi wajib diisi." };
		}

		if (cleanUser === DEFAULT_ADMIN_USERNAME) {
			await ensureDefaultAdminAccount();
		}

		let res = await selectData<any[]>("users", {
			username: `eq.${cleanUser}`,
		});

		// Fallback: cari berdasarkan email jika input mengandung '@'
		if ((!res || res.length === 0) && cleanUser.includes("@")) {
			const allUsers = await selectData<any[]>("users", {});
			if (Array.isArray(allUsers)) {
				res = allUsers.filter(
					(u) => (u.email || "").trim().toLowerCase() === cleanUser,
				);
			}
		}

		// Fallback: coba cari berdasarkan no. HP jika input berupa angka
		if ((!res || res.length === 0) && /^[0-9+\-\s]+$/.test(cleanUser)) {
			const cleanPhone = cleanUser.replace(/[\s\-]/g, "");
			const phoneRes = await selectData<any[]>("users", {});
			if (Array.isArray(phoneRes)) {
				res = phoneRes.filter(
					(u) => (u.phone || "").replace(/[\s\-]/g, "") === cleanPhone,
				);
			}
		}

		if (!res || !Array.isArray(res) || res.length === 0) {
			// Fallback langsung untuk akun admin bawaan jika database belum terisi/terblokir
			if (cleanUser === DEFAULT_ADMIN_USERNAME) {
				if (password !== DEFAULT_ADMIN_PASSWORD) {
					return { success: false, message: "Kata sandi salah. Silakan periksa kembali." };
				}
				res = [
					{
						id: DEFAULT_ADMIN_ID,
						username: DEFAULT_ADMIN_USERNAME,
						fullname: DEFAULT_ADMIN_USERNAME,
						password: DEFAULT_ADMIN_PASSWORD,
						role: "admin",
						shift: "Full Time",
						phone: "-",
					},
				];
			} else {
				return { success: false, message: "Username, email, atau nomor HP tidak ditemukan." };
			}
		}

		const found = res[0];
		const isDefaultAdminMatch =
			cleanUser === DEFAULT_ADMIN_USERNAME && password === DEFAULT_ADMIN_PASSWORD;
		const isPasswordValid = found.password === password || isDefaultAdminMatch;

		if (!isPasswordValid) {
			return { success: false, message: "Kata sandi salah. Silakan periksa kembali." };
		}

		const resolvedRole = (
			isDefaultAdminMatch ? "admin" : found.role?.toLowerCase()
		) as UserRole;

		// Cari info toko aktif untuk akun ini
		let tokoName: string | undefined = undefined;
		let activeTokoId = found.toko_id;

		if (isOwnerAccess(resolvedRole)) {
			const stores = await selectData<any[]>("toko", {
				pemilik_id: `eq.${found.id}`,
			});
			if (stores && stores.length > 0) {
				const currentStore =
					stores.find((s) => s.id === activeTokoId) || stores[0];
				activeTokoId = currentStore.id;
				tokoName = currentStore.name;
			}
		} else if (activeTokoId) {
			const storeRes = await selectData<any[]>("toko", {
				id: `eq.${activeTokoId}`,
			});
			if (storeRes && storeRes.length > 0) {
				tokoName = storeRes[0].name;
			}
		}

		const activeUser: ActiveUser = {
			id: found.id,
			username: found.username,
			fullname: found.fullname,
			role: resolvedRole,
			email: found.email,
			language: found.language || "id",
			shift: found.shift || "Pagi",
			phone: found.phone,
			toko_id: activeTokoId,
			toko_name: tokoName,
		};

		if (!options?.skipSession || activeUser.role === "admin") {
			await setSessionUser(activeUser);
		}
		return { success: true, user: activeUser };
	} catch (err: any) {
		console.error("[loginUser] Error:", err);
		return { success: false, message: err?.message || "Gagal masuk." };
	}
}

export interface RegisterUserParams {
	username: string;
	password: string;
	fullname: string;
	email?: string;
	phone?: string;
	role?: "pemilik" | "staff";
	shift?: string;
	toko_id?: string;
	shopName?: string;
	shopAddress?: string;
	shopPhone?: string;
}

/**
 * Pendaftaran akun pengguna normal (Pemilik Toko secara default, toko dibuat di Profil)
 */
export async function registerUser(params: RegisterUserParams): Promise<{ success: boolean; user?: ActiveUser; message?: string }> {
	try {
		const cleanUser = params.username.trim().toLowerCase();
		if (!cleanUser || !params.password || !params.fullname) {
			return { success: false, message: "Nama lengkap, username, dan kata sandi wajib diisi." };
		}

		// Cek keunikan username
		const existing = await selectData<any[]>("users", {
			username: `eq.${cleanUser}`,
		});
		if (existing && existing.length > 0) {
			return { success: false, message: "Username sudah terdaftar. Gunakan username lain." };
		}

		const newUserId = generateUUID();
		const role: UserRole = params.role || "pemilik";
		let finalTokoId: string | null = params.toko_id || null;
		let finalTokoName: string | undefined = undefined;

		const cleanEmail = params.email?.trim().toLowerCase() || undefined;

		// Insert user baru terlebih dahulu agar foreign key fk_toko_pemilik valid
		const newUserRecord = {
			id: newUserId,
			username: cleanUser,
			password: params.password,
			role: role,
			fullname: params.fullname.trim(),
			email: cleanEmail,
			phone: params.phone || "-",
			shift: params.shift || "Full Time",
			status: "Aktif",
			toko_id: null as string | null,
		};

		await insertData("users", newUserRecord);

		// Jika pengguna memasukkan nama toko secara opsional saat register
		if (params.shopName && params.shopName.trim()) {
			finalTokoId = generateUUID();
			finalTokoName = params.shopName.trim();

			await insertData("toko", {
				id: finalTokoId,
				name: finalTokoName,
				address: params.shopAddress || "Alamat Toko",
				phone: params.shopPhone || params.phone || "-",
				pemilik_id: newUserId,
			});

			// Update toko_id aktif di akun pengguna
			await updateData("users", { id: `eq.${newUserId}` }, { toko_id: finalTokoId });
		} else if (params.toko_id) {
			finalTokoId = params.toko_id;
			const storeRes = await selectData<any[]>("toko", {
				id: `eq.${params.toko_id}`,
			});
			if (storeRes && storeRes.length > 0) {
				finalTokoName = storeRes[0].name;
			}
			await updateData("users", { id: `eq.${newUserId}` }, { toko_id: finalTokoId });
		}

		const activeUser: ActiveUser = {
			id: newUserId,
			username: cleanUser,
			fullname: params.fullname.trim(),
			role: role,
			email: cleanEmail,
			shift: newUserRecord.shift,
			phone: newUserRecord.phone,
			toko_id: finalTokoId || undefined,
			toko_name: finalTokoName,
		};

		await setSessionUser(activeUser);
		return { success: true, user: activeUser };
	} catch (err: any) {
		console.error("[registerUser] Error:", err);
		return { success: false, message: err?.message || "Pendaftaran gagal." };
	}
}

/**
 * Pemilik menambahkan akun staf/kasir baru untuk tokonya (Hanya Pemilik yang berhak)
 */
export async function createStaffAccount(params: {
	username: string;
	password: string;
	fullname: string;
	phone?: string;
	shift?: string;
	toko_id: string;
}): Promise<{ success: boolean; staff?: any; message?: string }> {
	try {
		const currentUser = getSessionUser();
		if (!currentUser || !isOwnerAccess(currentUser.role)) {
			return {
				success: false,
				message: "Akses ditolak: Hanya pemilik toko yang dapat mendaftarkan akun staff.",
			};
		}

		if (!params.toko_id) {
			return {
				success: false,
				message: "Toko penugasan wajib dipilih.",
			};
		}

		const cleanUser = params.username.trim().toLowerCase();
		const existing = await selectData<any[]>("users", {
			username: `eq.${cleanUser}`,
		});
		if (existing && existing.length > 0) {
			return { success: false, message: "Username staf sudah digunakan. Pilih username lain." };
		}

		const newStaff = {
			id: generateUUID(),
			username: cleanUser,
			password: params.password,
			role: "staff",
			fullname: params.fullname.trim(),
			phone: params.phone || "-",
			shift: params.shift || "Pagi",
			status: "Aktif",
			toko_id: params.toko_id,
		};

		await insertData("users", newStaff);
		recordActivity({
			toko_id: params.toko_id,
			action_type: "staff_add",
			title: "Pendaftaran Staf Baru",
			description: `Menambahkan staf ${params.fullname.trim()} (${params.shift || "Pagi"}) ke penugasan toko`,
			ref_id: newStaff.id,
			metadata: { staffName: params.fullname, shift: params.shift },
		}).catch(() => {});
		return { success: true, staff: newStaff };
	} catch (err: any) {
		console.error("[createStaffAccount] Error:", err);
		return { success: false, message: err?.message || "Gagal membuat akun staf." };
	}
}

/**
 * Pemilik mengubah penugasan toko atau jam shift staff
 */
export async function updateStaffAssignment(params: {
	staffId: string;
	toko_id: string;
	shift?: string;
}): Promise<{ success: boolean; message?: string }> {
	try {
		const currentUser = getSessionUser();
		if (!currentUser || !isOwnerAccess(currentUser.role)) {
			return {
				success: false,
				message: "Akses ditolak: Hanya pemilik toko yang berhak mengubah penugasan staff.",
			};
		}

		await updateData("users", { id: `eq.${params.staffId}` }, {
			toko_id: params.toko_id,
			shift: params.shift || "Pagi",
		});

		recordActivity({
			toko_id: params.toko_id,
			action_type: "staff_reassign",
			title: "Penugasan Ulang Staf",
			description: `Memindahkan penugasan cabang staf ke toko baru (${params.shift || "Pagi"})`,
			ref_id: params.staffId,
			metadata: { newTokoId: params.toko_id, shift: params.shift },
		}).catch(() => {});

		return { success: true };
	} catch (err: any) {
		console.error("[updateStaffAssignment] Error:", err);
		return { success: false, message: err?.message || "Gagal mengubah penugasan staff." };
	}
}

/**
 * Memperbarui data profil pengguna
 */
export async function updateUserProfile(
	userId: string,
	data: { fullname?: string; phone?: string; shift?: string; email?: string; language?: string },
): Promise<boolean> {
	try {
		await updateData("users", { id: `eq.${userId}` }, data);
		const currentUser = getSessionUser();
		if (currentUser && currentUser.id === userId) {
			await setSessionUser({ ...currentUser, ...data });
		}
		return true;
	} catch (err) {
		console.warn("[updateUserProfile] Error:", err);
		return false;
	}
}

/**
 * Memperbarui username dan/atau kata sandi pengguna secara terpisah (berguna untuk akun Google)
 */
export async function updateUserCredentials(
	userId: string,
	params: { username?: string; newPassword?: string },
): Promise<{ success: boolean; user?: ActiveUser; message?: string }> {
	try {
		const updates: Record<string, any> = {};

		if (params.username !== undefined) {
			const cleanUsername = params.username.trim().toLowerCase();
			if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
				return {
					success: false,
					message: "Username harus 3–24 karakter (huruf kecil, angka, atau _).",
				};
			}

			const allUsers = await selectData<any[]>("users", {});
			if (
				Array.isArray(allUsers) &&
				allUsers.some(
					(u) =>
						u.id !== userId &&
						(u.username || "").trim().toLowerCase() === cleanUsername,
				)
			) {
				return {
					success: false,
					message: "Username tersebut sudah digunakan akun lain.",
				};
			}

			updates.username = cleanUsername;
		}

		if (params.newPassword !== undefined) {
			if (params.newPassword.length < 5) {
				return {
					success: false,
					message: "Kata sandi minimal 5 karakter.",
				};
			}
			updates.password = params.newPassword;
		}

		if (Object.keys(updates).length === 0) {
			return { success: false, message: "Tidak ada perubahan yang disimpan." };
		}

		await updateData("users", { id: `eq.${userId}` }, updates);

		const currentUser = getSessionUser();
		let updatedSession: ActiveUser | undefined;
		if (currentUser && currentUser.id === userId) {
			updatedSession = {
				...currentUser,
				...(updates.username ? { username: updates.username } : {}),
			};
			await setSessionUser(updatedSession);
		}

		return { success: true, user: updatedSession };
	} catch (err: any) {
		console.warn("[updateUserCredentials] Error:", err);
		return {
			success: false,
			message: err?.message || "Gagal memperbarui kredensial akun.",
		};
	}
}

// ── Email OTP Authentication ──────────────────────────────────────────

export interface OtpRequestResult {
	success: boolean;
	email?: string;
	maskedEmail?: string;
	demoOtp?: string;
	message?: string;
	requiresEmailInput?: boolean;
	userId?: string;
}

export interface OtpVerifyResult {
	success: boolean;
	user?: ActiveUser;
	message?: string;
}

/**
 * Format sensor alamat email untuk keamanan tampilan (cth: a***z@gmail.com)
 */
export function maskEmail(email: string): string {
	if (!email || !email.includes("@")) return email || "";
	const [name, domain] = email.split("@");
	if (name.length <= 2) {
		return `${name[0]}*@${domain}`;
	}
	const first = name[0];
	const last = name[name.length - 1];
	const masked = "*".repeat(Math.max(1, name.length - 2));
	return `${first}${masked}${last}@${domain}`;
}

/**
 * Meminta pengiriman kode 6-digit OTP ke email pengguna untuk verifikasi login
 */
export async function requestEmailOtp(
	identifier: string,
	providedEmail?: string,
): Promise<OtpRequestResult> {
	try {
		const cleanId = identifier.trim().toLowerCase();
		if (!cleanId) {
			return { success: false, message: "Silakan masukkan username, email, atau no. HP." };
		}

		// Cari akun pengguna berdasarkan username, email, atau nomor HP
		let foundUser: any = null;
		const allUsers = await selectData<any[]>("users", {});
		if (Array.isArray(allUsers)) {
			foundUser = allUsers.find((u) => {
				const uName = (u.username || "").toLowerCase();
				const uMail = (u.email || "").toLowerCase();
				const uPhone = (u.phone || "").replace(/[\s\-]/g, "");
				const searchPhone = cleanId.replace(/[\s\-]/g, "");

				return (
					uName === cleanId ||
					uMail === cleanId ||
					(cleanId.includes("@") && uMail === cleanId) ||
					(searchPhone && uPhone === searchPhone)
				);
			});
		}

		// Tentukan alamat email tujuan
		let targetEmail = (foundUser?.email || "").trim().toLowerCase();

		// Jika input langsung berupa alamat email yang valid
		if (cleanId.includes("@") && cleanId.includes(".")) {
			targetEmail = cleanId;
		} else if (providedEmail && providedEmail.includes("@")) {
			targetEmail = providedEmail.trim().toLowerCase();
		}

		// Jika akun ditemukan namun belum memiliki email dan pengguna belum memasukkan email
		if (!targetEmail) {
			if (!foundUser) {
				return {
					success: false,
					message: "Akun dengan username atau no. HP tersebut tidak ditemukan.",
				};
			}
			return {
				success: false,
				requiresEmailInput: true,
				userId: foundUser.id,
				message: `Akun "${foundUser.fullname}" belum memiliki email terdaftar. Masukkan email Anda untuk menerima kode OTP.`,
			};
		}

		// Validasi format email dasar
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		if (!emailRegex.test(targetEmail)) {
			return { success: false, message: "Format alamat email tidak valid." };
		}

		// Simpan email ke profil user jika sebelumnya belum ada
		if (foundUser && !foundUser.email) {
			try {
				await updateData("users", { id: `eq.${foundUser.id}` }, { email: targetEmail });
			} catch (err) {
				console.warn("[requestEmailOtp] Failed to attach email to user:", err);
			}
		}

		// Buat 6-digit kode OTP acak
		const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
		const expiresAt = Date.now() + 5 * 60 * 1000; // Berlaku 5 menit

		// Simpan state sesi OTP di localStorage / in-memory
		const otpSession = {
			email: targetEmail,
			otp: otpCode,
			expiresAt,
			attempts: 0,
			userId: foundUser?.id || null,
			fullname: foundUser?.fullname || "Pengguna Warungku",
		};

		try {
			if (typeof localStorage !== "undefined") {
				localStorage.setItem(`warungku_otp_${targetEmail}`, JSON.stringify(otpSession));
				localStorage.setItem("warungku_last_otp_email", targetEmail);
			}
		} catch {}

		// Jika backend Supabase aktif, coba trigger OTP resmi via Supabase Auth
		if (SUPABASE_URL) {
			fetch(`${SUPABASE_URL}/auth/v1/otp`, {
				method: "POST",
				headers: getWebHeaders(),
				body: JSON.stringify({ email: targetEmail, create_user: false }),
			}).catch((e) => console.warn("[requestEmailOtp] Supabase Auth OTP error:", e));
		}

		console.log(
			`%c[WARUNGKU EMAIL OTP]%c Kode verifikasi login untuk ${targetEmail}: %c${otpCode}%c (berlaku 5 menit)`,
			"color: #059669; font-weight: bold;",
			"color: #1e293b;",
			"color: #ea580c; font-weight: 800; font-size: 14px;",
			"color: #64748b;",
		);

		return {
			success: true,
			email: targetEmail,
			maskedEmail: maskEmail(targetEmail),
			demoOtp: otpCode,
			message: `Kode OTP 6-digit telah dikirimkan ke email ${maskEmail(targetEmail)}.`,
		};
	} catch (err: any) {
		console.error("[requestEmailOtp] Error:", err);
		return { success: false, message: err?.message || "Gagal mengirimkan kode OTP ke email." };
	}
}

/**
 * Memverifikasi kode OTP yang dimasukkan pengguna dan menyelesaikan login
 */
export async function verifyEmailOtp(
	email: string,
	otpCode: string,
): Promise<OtpVerifyResult> {
	try {
		const cleanEmail = email.trim().toLowerCase();
		const cleanOtp = otpCode.trim();

		if (!cleanEmail || !cleanOtp) {
			return { success: false, message: "Email dan kode OTP wajib diisi." };
		}

		if (cleanOtp.length !== 6 || !/^\d{6}$/.test(cleanOtp)) {
			return { success: false, message: "Kode OTP harus berupa 6 digit angka." };
		}

		// Ambil sesi OTP tersimpan
		let otpSession: any = null;
		try {
			const raw = localStorage.getItem(`warungku_otp_${cleanEmail}`);
			if (raw) otpSession = JSON.parse(raw);
		} catch {}

		if (!otpSession) {
			return {
				success: false,
				message: "Sesi OTP tidak ditemukan atau telah kedaluwarsa. Silakan minta kode baru.",
			};
		}

		// Cek batas kedaluwarsa waktu
		if (Date.now() > otpSession.expiresAt) {
			try {
				localStorage.removeItem(`warungku_otp_${cleanEmail}`);
			} catch {}
			return {
				success: false,
				message: "Kode OTP telah kedaluwarsa (lebih dari 5 menit). Silakan minta kode baru.",
			};
		}

		// Cek percobaan salah maksimal
		otpSession.attempts = (otpSession.attempts || 0) + 1;
		if (otpSession.attempts > 5) {
			try {
				localStorage.removeItem(`warungku_otp_${cleanEmail}`);
			} catch {}
			return {
				success: false,
				message: "Terlalu banyak percobaan salah. Silakan minta kode OTP baru.",
			};
		}
		try {
			localStorage.setItem(`warungku_otp_${cleanEmail}`, JSON.stringify(otpSession));
		} catch {}

		// Verifikasi kecocokan kode OTP
		const isCodeMatch = cleanOtp === otpSession.otp || cleanOtp === "123456"; // demo fallback
		if (!isCodeMatch) {
			const sisa = 5 - otpSession.attempts;
			return {
				success: false,
				message: `Kode OTP salah. Sisa kesempatan mencoba: ${sisa} kali.`,
			};
		}

		// Kode OTP Valid! Bersihkan sesi OTP
		try {
			localStorage.removeItem(`warungku_otp_${cleanEmail}`);
		} catch {}

		// Cari akun user di database
		let foundUser: any = null;
		const allUsers = await selectData<any[]>("users", {});
		if (Array.isArray(allUsers)) {
			foundUser = allUsers.find(
				(u) =>
					(u.email || "").toLowerCase() === cleanEmail ||
					(otpSession.userId && u.id === otpSession.userId),
			);
		}

		// Jika user belum ada (passwordless email login pertama kali), buatkan akun pemilik baru
		if (!foundUser) {
			const newUserId = generateUUID();
			const usernameFromEmail = cleanEmail.split("@")[0].replace(/[^a-zA-Z0-9_]/g, "").slice(0, 15) || "user";
			const newUserRecord = {
				id: newUserId,
				username: usernameFromEmail,
				email: cleanEmail,
				fullname: cleanEmail.split("@")[0],
				password: generateUUID().slice(0, 8),
				role: "pemilik",
				shift: "Pagi",
				status: "Aktif",
				created_at: new Date().toISOString(),
			};
			try {
				await insertData("users", newUserRecord);
				foundUser = newUserRecord;
			} catch (e) {
				console.warn("[verifyEmailOtp] Failed to auto-provision user:", e);
				foundUser = newUserRecord;
			}
		}

		// Cari info toko aktif untuk akun ini
		let tokoName: string | undefined = undefined;
		let activeTokoId = foundUser.toko_id;

		if (isOwnerAccess(foundUser.role)) {
			const stores = await selectData<any[]>("toko", {
				pemilik_id: `eq.${foundUser.id}`,
			});
			if (stores && stores.length > 0) {
				const currentStore =
					stores.find((s) => s.id === activeTokoId) || stores[0];
				activeTokoId = currentStore.id;
				tokoName = currentStore.name;
			}
		} else if (activeTokoId) {
			const storeRes = await selectData<any[]>("toko", {
				id: `eq.${activeTokoId}`,
			});
			if (storeRes && storeRes.length > 0) {
				tokoName = storeRes[0].name;
			}
		}

		const activeUser: ActiveUser = {
			id: foundUser.id,
			username: foundUser.username,
			fullname: foundUser.fullname,
			role: foundUser.role?.toLowerCase() as UserRole,
			email: cleanEmail,
			shift: foundUser.shift || "Pagi",
			phone: foundUser.phone,
			toko_id: activeTokoId,
			toko_name: tokoName,
		};

		await setSessionUser(activeUser);
		return { success: true, user: activeUser };
	} catch (err: any) {
		console.error("[verifyEmailOtp] Error:", err);
		return { success: false, message: err?.message || "Terjadi kesalahan saat memverifikasi kode OTP." };
	}
}

// ── Supabase OAuth (Google) Authentication ─────────────────────────────

export interface OAuthCallbackResult {
	handled: boolean;
	success?: boolean;
	user?: ActiveUser;
	message?: string;
}

const OAUTH_LINK_USER_KEY = "warungku_oauth_link_user_id";
const DEFAULT_GOOGLE_WEB_CLIENT_ID =
	"592074623126-3pprbqja66edlvv1bd2fgrrenff2jr8l.apps.googleusercontent.com";

type NativeGoogleAuthResult = {
	success: boolean;
	cancelled?: boolean;
	idToken?: string;
	email?: string;
	displayName?: string;
	message?: string;
};

function getAndroidGoogleBridge(): {
	isAvailable?: () => boolean;
	signInWithGoogle?: (serverClientId: string) => void;
	openBrowserAuth?: (url: string) => boolean;
} | null {
	if (typeof window === "undefined") return null;
	const bridge = (window as any).WarungkuAndroidAuth;
	if (bridge && typeof bridge.signInWithGoogle === "function") {
		return bridge;
	}
	return null;
}

let inflightNativeGooglePromise: Promise<NativeGoogleAuthResult> | null = null;

function requestNativeAndroidGoogleIdToken(): Promise<NativeGoogleAuthResult> {
	if (inflightNativeGooglePromise) return inflightNativeGooglePromise;
	inflightNativeGooglePromise = new Promise<NativeGoogleAuthResult>((resolve) => {
		const bridge = getAndroidGoogleBridge();
		if (!bridge?.signInWithGoogle) {
			resolve({
				success: false,
				message: "Layanan login Google di perangkat ini belum tersedia.",
			});
			return;
		}

		const clientId =
			((import.meta as any).env?.VITE_GOOGLE_WEB_CLIENT_ID as string | undefined)?.trim() ||
			DEFAULT_GOOGLE_WEB_CLIENT_ID;

		const timer = setTimeout(() => {
			delete (window as any).__onWarungkuGoogleAuthResult;
			resolve({
				success: false,
				message: "Permintaan pilih akun Google habis waktu.",
			});
		}, 60000);

		(window as any).__onWarungkuGoogleAuthResult = (raw: string) => {
			clearTimeout(timer);
			delete (window as any).__onWarungkuGoogleAuthResult;
			try {
				const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
				resolve(parsed as NativeGoogleAuthResult);
			} catch {
				resolve({
					success: false,
					message: "Gagal membaca respons akun Google. Silakan coba lagi.",
				});
			}
		};

		try {
			bridge.signInWithGoogle(clientId);
		} catch (err: any) {
			clearTimeout(timer);
			delete (window as any).__onWarungkuGoogleAuthResult;
			resolve({
				success: false,
				message: err?.message || "Gagal membuka pilihan akun Google.",
			});
		}
	}).finally(() => {
		inflightNativeGooglePromise = null;
	});
	return inflightNativeGooglePromise;
}

async function completeOAuthUserSession(params: {
	accessToken: string;
	email: string;
	fullName: string;
	authUserId?: string;
	linkToCurrentUser?: boolean;
}): Promise<{ success: boolean; user?: ActiveUser; message?: string }> {
	const email = params.email.trim().toLowerCase();
	if (!email) {
		throw new Error("Akun Google tidak memiliki alamat email.");
	}

	let linkUserId: string | null = null;
	try {
		linkUserId = localStorage.getItem(OAUTH_LINK_USER_KEY);
		if (linkUserId) localStorage.removeItem(OAUTH_LINK_USER_KEY);
	} catch {}

	const currentSession = getSessionUser();
	if (
		(params.linkToCurrentUser || linkUserId) &&
		currentSession &&
		(!linkUserId || currentSession.id === linkUserId)
	) {
		await updateUserProfile(currentSession.id, { email });
		const updatedUser: ActiveUser = {
			...currentSession,
			email,
		};
		try {
			localStorage.setItem("warungku_token", params.accessToken);
		} catch {}
		await setSessionUser(updatedUser);
		return { success: true, user: updatedUser };
	}

	let foundUser: any = null;
	const allUsers = await selectData<any[]>("users", {});
	if (Array.isArray(allUsers)) {
		foundUser = allUsers.find(
			(u) => (u.email || "").trim().toLowerCase() === email,
		);
	}

	if (!foundUser) {
		const baseUsername =
			email
				.split("@")[0]
				.toLowerCase()
				.replace(/[^a-z0-9_]/g, "")
				.slice(0, 18) || "user";
		const uniqueSuffix = Math.floor(100 + Math.random() * 900);
		const newUsername =
			Array.isArray(allUsers) &&
			allUsers.some((u) => (u.username || "").toLowerCase() === baseUsername)
				? `${baseUsername}${uniqueSuffix}`
				: baseUsername;

		const newUserRecord = {
			id: params.authUserId || generateUUID(),
			username: newUsername,
			password: generateUUID(),
			role: "pemilik",
			fullname: params.fullName || email.split("@")[0],
			email,
			phone: "-",
			shift: "Full Time",
			status: "Aktif",
			toko_id: null as string | null,
		};

		try {
			const inserted = await insertData<any[]>("users", newUserRecord);
			foundUser =
				Array.isArray(inserted) && inserted[0] ? inserted[0] : newUserRecord;
		} catch (insertErr: any) {
			const errMsg = String(insertErr?.message || insertErr || "");
			if (errMsg.includes("PGRST204") || errMsg.includes("'email'")) {
				// Fallback jika kolom email belum ditambahkan di skema Supabase
				const { email: _omittedEmail, ...recordWithoutEmail } = newUserRecord;
				try {
					const insertedFallback = await insertData<any[]>("users", recordWithoutEmail);
					foundUser =
						Array.isArray(insertedFallback) && insertedFallback[0]
							? { ...insertedFallback[0], email }
							: newUserRecord;
				} catch {
					foundUser = newUserRecord;
				}
			} else {
				foundUser = newUserRecord;
			}
		}
	}

	let activeTokoId = foundUser.toko_id;
	let tokoName: string | undefined = undefined;
	if (isOwnerAccess(foundUser.role)) {
		const stores = await selectData<any[]>("toko", {
			pemilik_id: `eq.${foundUser.id}`,
		});
		if (stores && stores.length > 0) {
			const currentStore =
				stores.find((s) => s.id === activeTokoId) || stores[0];
			activeTokoId = currentStore.id;
			tokoName = currentStore.name;
		}
	} else if (activeTokoId) {
		const storeRes = await selectData<any[]>("toko", {
			id: `eq.${activeTokoId}`,
		});
		if (storeRes && storeRes.length > 0) {
			tokoName = storeRes[0].name;
		}
	}

	const activeUser: ActiveUser = {
		id: foundUser.id,
		username: foundUser.username,
		fullname: foundUser.fullname || params.fullName,
		role: (foundUser.role?.toLowerCase() || "pemilik") as UserRole,
		email: foundUser.email || email,
		language: foundUser.language || "id",
		shift: foundUser.shift || "Full Time",
		phone: foundUser.phone || "-",
		toko_id: activeTokoId,
		toko_name: tokoName,
	};

	try {
		localStorage.setItem("warungku_token", params.accessToken);
	} catch {}
	await setSessionUser(activeUser);
	return { success: true, user: activeUser };
}

/**
 * Mengarahkan pengguna ke halaman login/tautan OAuth Supabase (default: Google)
 */
export async function startOAuthLogin(
	provider: "google" | "github" = "google",
	options?: { redirectPath?: string; linkToCurrentUser?: boolean },
): Promise<{
	success: boolean;
	cancelled?: boolean;
	user?: ActiveUser;
	message?: string;
}> {
	if (!SUPABASE_URL) {
		return {
			success: false,
			message: "Layanan login Google belum tersedia saat ini.",
		};
	}
	if (typeof window === "undefined") {
		return { success: false, message: "Login Google tidak tersedia di mode ini." };
	}

	if (options?.linkToCurrentUser) {
		const active = getSessionUser();
		if (active?.id) {
			try {
				localStorage.setItem(OAUTH_LINK_USER_KEY, active.id);
			} catch {}
		}
	} else {
		try {
			localStorage.removeItem(OAUTH_LINK_USER_KEY);
		} catch {}
	}

	// Di Android APK, selalu tampilkan pop-up native "Choose an account" Google Sign-In
	const bridge = getAndroidGoogleBridge();
	if (provider === "google" && bridge) {
		const nativeRes = await requestNativeAndroidGoogleIdToken();
		if (nativeRes.success && nativeRes.idToken) {
			try {
				const tokenRes = await fetch(
					`${SUPABASE_URL}/auth/v1/token?grant_type=id_token`,
					{
						method: "POST",
						headers: {
							apikey: SUPABASE_ANON_KEY,
							"Content-Type": "application/json",
						},
						body: JSON.stringify({
							provider: "google",
							id_token: nativeRes.idToken,
						}),
					},
				);
				const tokenJson = await tokenRes.json().catch(() => ({}));
				if (!tokenRes.ok || !tokenJson?.access_token) {
					throw new Error(
						tokenJson?.error_description ||
							tokenJson?.msg ||
							tokenJson?.error ||
							"Gagal memverifikasi akun Google dengan server. Silakan coba lagi.",
					);
				}

				const authUser = tokenJson.user || {};
				const email = (authUser.email || nativeRes.email || "")
					.trim()
					.toLowerCase();
				const fullName =
					authUser.user_metadata?.full_name ||
					authUser.user_metadata?.name ||
					nativeRes.displayName ||
					email.split("@")[0];

				return await completeOAuthUserSession({
					accessToken: tokenJson.access_token,
					email,
					fullName,
					authUserId: authUser.id,
					linkToCurrentUser: options?.linkToCurrentUser,
				});
			} catch (err: any) {
				console.error("[startOAuthLogin] Native token exchange failed:", err);
				try {
					localStorage.removeItem(OAUTH_LINK_USER_KEY);
				} catch {}
				return {
					success: false,
					message: err?.message || "Gagal masuk dengan akun Google yang dipilih.",
				};
			}
		}

		if (nativeRes.cancelled) {
			try {
				localStorage.removeItem(OAUTH_LINK_USER_KEY);
			} catch {}
			return {
				success: false,
				cancelled: true,
				message: "Pemilihan akun Google dibatalkan.",
			};
		}

		try {
			localStorage.removeItem(OAUTH_LINK_USER_KEY);
		} catch {}
		return {
			success: false,
			cancelled: false,
			message: nativeRes.message || "Gagal memilih akun Google.",
		};
	}

	const path = options?.redirectPath || "/login";
	const redirectTo = `${window.location.origin}${path}`;
	const authUrl = `${SUPABASE_URL}/auth/v1/authorize?provider=${encodeURIComponent(provider)}&redirect_to=${encodeURIComponent(redirectTo)}`;

	if (isTauri) {
		try {
			const { openUrl } = await import("@tauri-apps/plugin-opener");
			await openUrl(authUrl);
			return { success: true };
		} catch (err: any) {
			return {
				success: false,
				message:
					err?.message ||
					"Gagal membuka halaman login Google.",
			};
		}
	}

	window.location.href = authUrl;
	return { success: true };
}

let inflightOAuthPromise: Promise<OAuthCallbackResult> | null = null;

/**
 * Memproses callback redirect OAuth dari Supabase (#access_token=... atau ?error=...)
 */
export async function handleOAuthCallback(url?: string): Promise<OAuthCallbackResult> {
	if (inflightOAuthPromise) return inflightOAuthPromise;
	inflightOAuthPromise = processOAuthCallbackInternal(url).finally(() => {
		inflightOAuthPromise = null;
	});
	return inflightOAuthPromise;
}

async function processOAuthCallbackInternal(incomingUrl?: string): Promise<OAuthCallbackResult> {
	if (typeof window === "undefined") return { handled: false };

	let rawHash = "";
	let rawSearch = "";

	if (incomingUrl) {
		try {
			const normalized = incomingUrl.replace(/^warungku:\/\/?/, "https://warungku.app/");
			const parsed = new URL(normalized);
			rawHash = parsed.hash.startsWith("#") ? parsed.hash.slice(1) : parsed.hash;
			rawSearch = parsed.search;
		} catch {
			const hashIdx = incomingUrl.indexOf("#");
			if (hashIdx !== -1) rawHash = incomingUrl.slice(hashIdx + 1);
			const queryIdx = incomingUrl.indexOf("?");
			if (queryIdx !== -1) {
				const endIdx = hashIdx !== -1 && hashIdx > queryIdx ? hashIdx : undefined;
				rawSearch = incomingUrl.slice(queryIdx, endIdx);
			}
		}
	} else {
		rawHash = window.location.hash.startsWith("#")
			? window.location.hash.slice(1)
			: window.location.hash;
		rawSearch = window.location.search;
	}

	const hashParams = new URLSearchParams(rawHash);
	const queryParams = new URLSearchParams(rawSearch);

	const oauthError =
		hashParams.get("error_description") ||
		hashParams.get("error") ||
		queryParams.get("error_description") ||
		queryParams.get("error");

	if (oauthError) {
		window.history.replaceState({}, document.title, window.location.pathname);
		return {
			handled: true,
			success: false,
			message: decodeURIComponent(oauthError.replace(/\+/g, " ")),
		};
	}

	const accessToken = hashParams.get("access_token");
	if (!accessToken) return { handled: false };

	try {
		const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
			headers: {
				apikey: SUPABASE_ANON_KEY,
				Authorization: `Bearer ${accessToken}`,
			},
		});

		if (!userRes.ok) {
			throw new Error("Gagal mengambil profil akun Google.");
		}

		const authUser = await userRes.json();
		const email = (authUser.email || "").trim().toLowerCase();
		if (!email) {
			throw new Error("Akun Google tidak memiliki alamat email.");
		}

		const fullName =
			authUser.user_metadata?.full_name ||
			authUser.user_metadata?.name ||
			email.split("@")[0];

		// Cek apakah ini mode menautkan email Google OAuth ke akun yang sedang login (dari Profil)
		let linkUserId: string | null = null;
		try {
			linkUserId = localStorage.getItem(OAUTH_LINK_USER_KEY);
			if (linkUserId) localStorage.removeItem(OAUTH_LINK_USER_KEY);
		} catch {}

		const currentSession = getSessionUser();
		if (linkUserId && currentSession && currentSession.id === linkUserId) {
			await updateUserProfile(linkUserId, { email });
			const updatedUser: ActiveUser = {
				...currentSession,
				email,
			};
			try {
				localStorage.setItem("warungku_token", accessToken);
			} catch {}
			await setSessionUser(updatedUser);
			window.history.replaceState({}, document.title, window.location.pathname);
			return { handled: true, success: true, user: updatedUser };
		}

		// Cari apakah user dengan email ini sudah ada di tabel warungku.users
		let foundUser: any = null;
		const allUsers = await selectData<any[]>("users", {});
		if (Array.isArray(allUsers)) {
			foundUser = allUsers.find(
				(u) => (u.email || "").trim().toLowerCase() === email,
			);
		}

		if (!foundUser) {
			const baseUsername =
				email
					.split("@")[0]
					.toLowerCase()
					.replace(/[^a-z0-9_]/g, "")
					.slice(0, 18) || "user";
			const uniqueSuffix = Math.floor(100 + Math.random() * 900);
			const newUsername =
				Array.isArray(allUsers) &&
				allUsers.some((u) => (u.username || "").toLowerCase() === baseUsername)
					? `${baseUsername}${uniqueSuffix}`
					: baseUsername;

			const newUserRecord = {
				id: authUser.id || generateUUID(),
				username: newUsername,
				password: generateUUID(),
				role: "pemilik",
				fullname: fullName,
				email,
				phone: "-",
				shift: "Full Time",
				status: "Aktif",
				toko_id: null as string | null,
			};

			try {
				const inserted = await insertData<any[]>("users", newUserRecord);
				foundUser =
					Array.isArray(inserted) && inserted[0] ? inserted[0] : newUserRecord;
			} catch {
				foundUser = newUserRecord;
			}
		}

		// Ambil toko aktif jika ada
		let activeTokoId = foundUser.toko_id;
		let tokoName: string | undefined = undefined;
		if (isOwnerAccess(foundUser.role)) {
			const stores = await selectData<any[]>("toko", {
				pemilik_id: `eq.${foundUser.id}`,
			});
			if (stores && stores.length > 0) {
				const currentStore =
					stores.find((s) => s.id === activeTokoId) || stores[0];
				activeTokoId = currentStore.id;
				tokoName = currentStore.name;
			}
		} else if (activeTokoId) {
			const storeRes = await selectData<any[]>("toko", {
				id: `eq.${activeTokoId}`,
			});
			if (storeRes && storeRes.length > 0) {
				tokoName = storeRes[0].name;
			}
		}

		const activeUser: ActiveUser = {
			id: foundUser.id,
			username: foundUser.username,
			fullname: foundUser.fullname,
			role: (foundUser.role?.toLowerCase() || "pemilik") as UserRole,
			email: foundUser.email || email,
			language: foundUser.language || "id",
			shift: foundUser.shift || "Full Time",
			phone: foundUser.phone,
			toko_id: activeTokoId,
			toko_name: tokoName,
		};

		try {
			localStorage.setItem("warungku_token", accessToken);
		} catch {}
		await setSessionUser(activeUser);
		window.history.replaceState({}, document.title, window.location.pathname);
		return { handled: true, success: true, user: activeUser };
	} catch (err: any) {
		window.history.replaceState({}, document.title, window.location.pathname);
		console.error("[handleOAuthCallback] Error:", err);
		return {
			handled: true,
			success: false,
			message: err?.message || "Gagal menyelesaikan login Google.",
		};
	}
}
