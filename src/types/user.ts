export type UserRole = "pemilik" | "staff" | "admin";

export function isOwnerAccess(role?: string | null): boolean {
  const normalized = role?.toLowerCase();
  return normalized === "pemilik" || normalized === "admin";
}

export interface ActiveUser {
  id: string;
  username: string;
  fullname: string;
  role: UserRole;
  email?: string;
  language?: string;
  shift?: string;
  phone?: string;
  toko_id?: string;
  toko_name?: string;
}

export interface StoreInfo {
  id: string;
  name: string;
  address?: string;
  phone?: string;
  pemilik_id?: string;
}
