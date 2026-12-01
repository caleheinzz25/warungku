import { createSignal, onMount, For, Show, createMemo } from "solid-js";
import { useNavigate } from "@tanstack/solid-router";
import {
  getSessionUser,
  setSessionUser,
  selectData,
  switchToko,
  fetchOwnerStores,
  createTokoForOwner,
  fetchTokoStaff,
  updateUserProfile,
  updateUserCredentials,
  getSuppliers,
  addSupplier,
  removeSupplier,
  startOAuthLogin,
  handleOAuthCallback,
  type SupplierItem,
  type TokoItem,
} from "../services/database";
import { useKasbonStore } from "../store/kasbonStore";
import { isOwnerAccess } from "../types";
import { validateIndonesianPhone } from "../utils/phoneValidation";
import { getSavedThemePreference, setThemePreference, type ThemePreference } from "../utils/theme";
import {
  SUPPORTED_LANGUAGES,
  getLanguageOption,
  setAppLanguage,
} from "../utils/language";
import { useI18n } from "../i18n";

export default function ProfilePage() {
  const navigate = useNavigate();
  const { currentUser, setCurrentUser, currentTokoName, showToast, logout } = useKasbonStore();

  const [stores, setStores] = createSignal<TokoItem[]>([]);
  const [staffCount, setStaffCount] = createSignal(0);
  const [loadingStores, setLoadingStores] = createSignal(false);

  // Modals
  const [showAddTokoModal, setShowAddTokoModal] = createSignal(false);
  const [newTokoName, setNewTokoName] = createSignal("");
  const [newTokoAddress, setNewTokoAddress] = createSignal("");
  const [newTokoPhone, setNewTokoPhone] = createSignal("");
  const [isSubmittingToko, setIsSubmittingToko] = createSignal(false);
  const [isLinkingGoogle, setIsLinkingGoogle] = createSignal(false);
  const [suppliers, setSuppliers] = createSignal<SupplierItem[]>([]);
  const [showAddSupplierModal, setShowAddSupplierModal] = createSignal(false);
  const [newSupplierName, setNewSupplierName] = createSignal("");
  const [newSupplierPhone, setNewSupplierPhone] = createSignal("");

  const [showEditProfileModal, setShowEditProfileModal] = createSignal(false);
  const [editFullname, setEditFullname] = createSignal("");
  const [editEmail, setEditEmail] = createSignal("");
  const [editPhone, setEditPhone] = createSignal("");
  const [editShift, setEditShift] = createSignal("");

  const [showEditUsernameModal, setShowEditUsernameModal] = createSignal(false);
  const [editUsernameVal, setEditUsernameVal] = createSignal("");
  const [isSavingUsername, setIsSavingUsername] = createSignal(false);

  const [showEditPasswordModal, setShowEditPasswordModal] = createSignal(false);
  const [editPasswordVal, setEditPasswordVal] = createSignal("");
  const [editConfirmPasswordVal, setEditConfirmPasswordVal] = createSignal("");
  const [showPasswordText, setShowPasswordText] = createSignal(false);
  const [isSavingPassword, setIsSavingPassword] = createSignal(false);

  const { currentLang, setLanguage, t } = useI18n();
  const [showLanguageModal, setShowLanguageModal] = createSignal(false);
  const [themePref, setThemePref] = createSignal<ThemePreference>(getSavedThemePreference());

  const user = createMemo(() => currentUser() || getSessionUser());

  const avatarInitials = createMemo(() => {
    const name = user()?.fullname || user()?.username || "WK";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  });

  const loadUserData = async () => {
    const usr = user();
    if (!usr) return;
    setLoadingStores(true);
    try {
      // Sinkronisasi data user terbaru dari Supabase (termasuk email)
      const userRows = await selectData<any[]>("users", { id: `eq.${usr.id}` });
      if (Array.isArray(userRows) && userRows.length > 0) {
        const fresh = userRows[0];
        const updatedUser: any = {
          ...usr,
          email: fresh.email || usr.email,
          phone: fresh.phone && fresh.phone !== "-" ? fresh.phone : usr.phone,
          fullname: fresh.fullname || usr.fullname,
          shift: fresh.shift || usr.shift,
          language: fresh.language || usr.language,
        };
        setCurrentUser(updatedUser);
        await setSessionUser(updatedUser);
        setEditEmail(updatedUser.email || "");
        if (updatedUser.phone && updatedUser.phone !== "-") {
          setEditPhone(updatedUser.phone);
        }
      }

      if (isOwnerAccess(usr.role)) {
        const ownedStores = await fetchOwnerStores(usr.id);
        if (ownedStores.length === 0 && (usr.toko_id || usr.toko_name)) {
          ownedStores.push({
            id: usr.toko_id || "default-store",
            name: usr.toko_name || currentTokoName() || "Warung Saya",
            address: "Warung Utama",
          });
        }
        setStores(ownedStores);
        const targetTokoId = usr.toko_id || ownedStores[0]?.id;
        if (targetTokoId) {
          const list = await fetchTokoStaff(targetTokoId);
          setStaffCount(list.length);
          setSuppliers(getSuppliers(targetTokoId));
        } else {
          setStaffCount(0);
          setSuppliers(getSuppliers(null));
        }
      } else if (usr.toko_id) {
        setStores([{ id: usr.toko_id, name: usr.toko_name || currentTokoName() || "Warung Saya", address: "Toko Penugasan" }]);
        setSuppliers(getSuppliers(usr.toko_id));
      }
    } catch (e) {
      console.warn("Failed to load user stores:", e);
    } finally {
      setLoadingStores(false);
    }
  };

  onMount(async () => {
    const oauthRes = await handleOAuthCallback();
    if (oauthRes.handled) {
      if (oauthRes.success && oauthRes.user) {
        setCurrentUser(oauthRes.user);
        setEditEmail(oauthRes.user.email || "");
        showToast(`Email Google (${oauthRes.user.email}) berhasil dihubungkan!`);
      } else if (oauthRes.message) {
        showToast(oauthRes.message);
      }
    }

    const usr = user();
    if (!usr) { navigate({ to: "/login" }); return; }
    setEditFullname(usr.fullname);
    setEditEmail(usr.email || "");
    setEditPhone(usr.phone || "");
    setEditShift(usr.shift || "Full Time");
    loadUserData();
  });

  const handleSwitchStore = (st: TokoItem) => {
    switchToko(st.id, st.name);
    showToast(`Berpindah ke: ${st.name}`);
    loadUserData();
  };

  const handleCreateToko = async (e: Event) => {
    e.preventDefault();
    const usr = user();
    if (!usr || !newTokoName().trim()) { showToast("Nama warung/toko wajib diisi!"); return; }
    if (usr.role !== "admin" && stores().length >= 3) { showToast("Batas maksimal 3 toko telah tercapai."); return; }

    let formattedTokoPhone = newTokoPhone().trim();
    if (formattedTokoPhone && formattedTokoPhone !== "-") {
      const check = validateIndonesianPhone(formattedTokoPhone, { allowLandline: true });
      if (!check.valid) {
        showToast(check.error || "Nomor telepon toko tidak valid.");
        return;
      }
      formattedTokoPhone = check.normalized;
    }

    setIsSubmittingToko(true);
    try {
      const res = await createTokoForOwner(usr.id, newTokoName().trim(), newTokoAddress().trim(), formattedTokoPhone);
      if (res.success && res.toko) {
        showToast(`Warung "${res.toko.name}" berhasil dibuat & diaktifkan!`);
        setShowAddTokoModal(false);
        setNewTokoName(""); setNewTokoAddress(""); setNewTokoPhone("");
        handleSwitchStore(res.toko);
      } else {
        showToast(res.message || "Gagal membuat warung baru.");
      }
    } catch (err: any) {
      showToast(err?.message || "Terjadi kesalahan.");
    } finally {
      setIsSubmittingToko(false);
    }
  };

  const handleSaveProfile = async (e: Event) => {
    e.preventDefault();
    const usr = user();
    if (!usr) return;

    const cleanEmail = editEmail().trim().toLowerCase();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      showToast("Format alamat email tidak valid.");
      return;
    }

    let cleanPhone = editPhone().trim();
    if (cleanPhone && cleanPhone !== "-") {
      const check = validateIndonesianPhone(cleanPhone);
      if (!check.valid) {
        showToast(check.error || "Nomor HP/WhatsApp tidak valid.");
        return;
      }
      cleanPhone = check.normalized;
    }

    const ok = await updateUserProfile(usr.id, {
      fullname: editFullname().trim(),
      email: cleanEmail || undefined,
      phone: cleanPhone,
      shift: editShift().trim(),
    });
    if (ok) {
      const refreshed = getSessionUser();
      if (refreshed) setCurrentUser(refreshed);
      showToast("Profil berhasil diperbarui!");
      setShowEditProfileModal(false);
    } else {
      showToast("Gagal memperbarui profil.");
    }
  };

  const openEditUsernameModal = () => {
    setEditUsernameVal(user()?.username || "");
    setShowEditUsernameModal(true);
  };

  const handleSaveUsername = async (e: Event) => {
    e.preventDefault();
    const usr = user();
    if (!usr) return;
    setIsSavingUsername(true);
    try {
      const res = await updateUserCredentials(usr.id, {
        username: editUsernameVal(),
      });
      if (!res.success) {
        showToast(res.message || "Gagal memperbarui username.");
        return;
      }
      if (res.user) setCurrentUser(res.user);
      setShowEditUsernameModal(false);
      showToast(`Username berhasil diubah menjadi @${res.user?.username || editUsernameVal().trim().toLowerCase()}!`);
    } finally {
      setIsSavingUsername(false);
    }
  };

  const openEditPasswordModal = () => {
    setEditPasswordVal("");
    setEditConfirmPasswordVal("");
    setShowPasswordText(false);
    setShowEditPasswordModal(true);
  };

  const handleSavePassword = async (e: Event) => {
    e.preventDefault();
    const usr = user();
    if (!usr) return;
    if (editPasswordVal().length < 5) {
      showToast("Kata sandi minimal 5 karakter.");
      return;
    }
    if (editPasswordVal() !== editConfirmPasswordVal()) {
      showToast("Konfirmasi kata sandi tidak cocok.");
      return;
    }
    setIsSavingPassword(true);
    try {
      const res = await updateUserCredentials(usr.id, {
        newPassword: editPasswordVal(),
      });
      if (!res.success) {
        showToast(res.message || "Gagal memperbarui kata sandi.");
        return;
      }
      setShowEditPasswordModal(false);
      showToast("Kata sandi berhasil diperbarui! Anda kini dapat login dengan username/email & kata sandi ini.");
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleLinkGoogleEmail = async (e?: Event) => {
    e?.preventDefault();
    e?.stopPropagation();
    setIsLinkingGoogle(true);
    showToast("Membuka pilihan akun Google...");
    const resetTimer = setTimeout(() => {
      setIsLinkingGoogle(false);
    }, 60000);
    const res = await startOAuthLogin("google", {
      redirectPath: "/profile",
      linkToCurrentUser: true,
    });
    if (!res.success) {
      clearTimeout(resetTimer);
      setIsLinkingGoogle(false);
      if (!res.cancelled) {
        showToast(res.message || "Gagal menghubungkan akun Google.");
      }
      return;
    }
    if (res.user) {
      clearTimeout(resetTimer);
      setIsLinkingGoogle(false);
      setCurrentUser(res.user);
      setEditEmail(res.user.email || "");
      window.dispatchEvent(new CustomEvent("warungku-session-changed"));
      showToast(`Email Google (${res.user.email || ""}) berhasil ditautkan!`);
    }
  };

  const handleLogout = () => { logout(); navigate({ to: "/login" }); };

  const handleAddSupplier = (e: Event) => {
    e.preventDefault();
    const tokoId = user()?.toko_id || stores()[0]?.id || null;
    let cleanPhone = newSupplierPhone().trim();
    if (cleanPhone) {
      const check = validateIndonesianPhone(cleanPhone, { allowLandline: true });
      if (!check.valid) {
        showToast(check.error || "Nomor telepon pemasok tidak valid.");
        return;
      }
      cleanPhone = check.normalized;
    }

    const res = addSupplier(tokoId, newSupplierName(), cleanPhone);
    if (res.success && res.supplier) {
      setSuppliers(getSuppliers(tokoId));
      setNewSupplierName("");
      setNewSupplierPhone("");
      setShowAddSupplierModal(false);
      showToast(`Pemasok "${res.supplier.name}" berhasil didaftarkan.`);
    } else {
      showToast(res.message || "Gagal menambahkan pemasok.");
    }
  };

  const handleRemoveSupplier = (sup: SupplierItem) => {
    const tokoId = user()?.toko_id || stores()[0]?.id || null;
    removeSupplier(tokoId, sup.id);
    setSuppliers(getSuppliers(tokoId));
    showToast(`Pemasok "${sup.name}" dihapus.`);
  };

  return (
    <div class="pf-page">
      {/* ── HERO HEADER ─────────────────────────────────────── */}
      <div class="pf-hero">
        <div class="pf-hero-bg" />
        <div class="pf-hero-content">
          <div class="pf-avatar">
            {avatarInitials()}
          </div>
          <div class="pf-hero-info">
            <h1 class="pf-hero-name">{user()?.fullname || "Pengguna Warungku"}</h1>
            <div class="pf-hero-meta">
              <span class="pf-role-badge" classList={{ "pf-role-owner": isOwnerAccess(user()?.role), "pf-role-staff": !isOwnerAccess(user()?.role) }}>
                {isOwnerAccess(user()?.role) ? t("profile.ownerRole") : t("profile.staffRole")}
              </span>
              <span class="pf-hero-toko">{currentTokoName() || t("profile.noStore")}</span>
            </div>
          </div>
          <button class="pf-edit-btn" onClick={() => setShowEditProfileModal(true)}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            {t("profile.edit")}
          </button>
        </div>
      </div>

      {/* ── SECTION: AKUN ─────────────────────────────────── */}
      <div class="pf-section-label">{t("profile.accountInfo")}</div>
      <div class="pf-card">
        <div class="pf-row">
          <div class="pf-row-icon pf-icon-blue">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              <circle cx="12" cy="7" r="4" stroke="currentColor" stroke-width="2"/>
            </svg>
          </div>
          <div class="pf-row-body">
            <span class="pf-row-label">{t("profile.fullName")}</span>
            <span class="pf-row-val">{user()?.fullname || "—"}</span>
          </div>
          <button type="button" class="pf-row-action" onClick={() => setShowEditProfileModal(true)}>{t("profile.edit")}</button>
        </div>
        <div class="pf-divider"/>
        <div class="pf-row">
          <div class="pf-row-icon pf-icon-purple">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" stroke="currentColor" stroke-width="2"/>
            </svg>
          </div>
          <div class="pf-row-body">
            <span class="pf-row-label">{t("profile.usernameId")}</span>
            <span class="pf-row-val pf-mono">@{user()?.username || "—"}</span>
          </div>
          <button type="button" class="pf-row-action" onClick={openEditUsernameModal}>{t("profile.edit")}</button>
        </div>
        <div class="pf-divider"/>
        <div class="pf-row">
          <div class="pf-row-icon pf-icon-orange">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="11" width="18" height="11" rx="2" stroke="currentColor" stroke-width="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
          </div>
          <div class="pf-row-body">
            <span class="pf-row-label">Kata Sandi</span>
            <span class="pf-row-val pf-mono">••••••••</span>
          </div>
          <button type="button" class="pf-row-action" onClick={openEditPasswordModal}>Ubah</button>
        </div>
        <div class="pf-divider"/>
        <div class="pf-row">
          <div class="pf-row-icon pf-icon-blue">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" stroke="currentColor" stroke-width="2" />
              <polyline points="22,6 12,13 2,6" stroke="currentColor" stroke-width="2" />
            </svg>
          </div>
          <div class="pf-row-body">
            <span class="pf-row-label">Email</span>
            <span class="pf-row-val">{user()?.email || t("profile.notFilled")}</span>
          </div>
          <button
            type="button"
            class="pf-row-action"
            disabled={isLinkingGoogle()}
            onClick={handleLinkGoogleEmail}
            title="Daftarkan atau hubungkan email menggunakan Google"
          >
            {isLinkingGoogle()
              ? "Menghubungkan..."
              : user()?.email
                ? t("profile.changeOAuth")
                : t("profile.linkGoogle")}
          </button>
        </div>
        <div class="pf-divider"/>
        <div class="pf-row">
          <div class="pf-row-icon pf-icon-green">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </div>
          <div class="pf-row-body">
            <span class="pf-row-label">{t("profile.phone")}</span>
            <span class="pf-row-val">{user()?.phone && user()?.phone !== "-" ? user()!.phone : t("profile.notFilled")}</span>
          </div>
          <button class="pf-row-action" onClick={() => setShowEditProfileModal(true)}>{t("profile.edit")}</button>
        </div>
        <div class="pf-divider"/>
        <div class="pf-row">
          <div class="pf-row-icon pf-icon-orange">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2"/>
              <polyline points="12 6 12 12 16 14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </div>
          <div class="pf-row-body">
            <span class="pf-row-label">{t("profile.shift")}</span>
            <span class="pf-row-val">{user()?.shift || "Full Time"}</span>
          </div>
          <button class="pf-row-action" onClick={() => setShowEditProfileModal(true)}>{t("profile.edit")}</button>
        </div>
      </div>

      {/* ── SECTION: WARUNG & TOKO (Pemilik & Admin) ───────────────── */}
      <Show when={isOwnerAccess(user()?.role)}>
        <div class="pf-section-label">
          {t("profile.storesAndBranches")}
          <span class="pf-section-badge">
            {user()?.role === "admin" ? `${stores().length}` : `${stores().length}/3`}
          </span>
        </div>
        <div class="pf-card">
          <Show when={loadingStores()} fallback={
            <>
              <Show when={stores().length === 0}>
                <div class="pf-empty">
                  <div class="pf-empty-icon">🏪</div>
                  <p>{t("profile.noStoresYet")}</p>
                  <button class="pf-btn-primary" onClick={() => setShowAddTokoModal(true)}>{t("profile.createStoreNow")}</button>
                </div>
              </Show>
              <For each={stores()}>
                {(st, i) => {
                  const isActive = () => st.id === user()?.toko_id || (!user()?.toko_id && i() === 0);
                  const storeDisplayName = () => st.name?.trim() || user()?.toko_name || currentTokoName() || "Warung Saya";
                  return (
                    <>
                      <Show when={i() > 0}><div class="pf-divider"/></Show>
                      <div class="pf-row pf-store-row" classList={{ "pf-store-active": isActive() }}>
                        <div class="pf-store-dot" classList={{ "pf-store-dot-active": isActive() }} />
                        <div class="pf-row-body">
                          <span class="pf-row-label">
                            <span class="pf-store-name-text">{storeDisplayName()}</span>
                            <Show when={isActive()}>
                              <span class="pf-active-chip">{t("profile.active")}</span>
                            </Show>
                          </span>
                          <span class="pf-row-val pf-small">{st.address || t("profile.noAddress")}</span>
                        </div>
                        <Show when={!isActive()}>
                          <button class="pf-row-action" onClick={() => handleSwitchStore(st)}>{t("profile.select")}</button>
                        </Show>
                      </div>
                    </>
                  );
                }}
              </For>
              <Show when={stores().length > 0 && (user()?.role === "admin" || stores().length < 3)}>
                <div class="pf-divider"/>
                <button class="pf-add-store-btn" onClick={() => setShowAddTokoModal(true)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <line x1="12" y1="5" x2="12" y2="19" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                    <line x1="5" y1="12" x2="19" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                  </svg>
                  {t("profile.addStore")}
                </button>
              </Show>
            </>
          }>
            <div class="pf-loading">{t("profile.loadingStores")}</div>
          </Show>
        </div>
      </Show>

      {/* ── SECTION: PEMASOK / AGEN KULAKAN (Pemilik & Admin) ── */}
      <Show when={isOwnerAccess(user()?.role)}>
        <div class="pf-section-label">
          {t("profile.suppliersTitle")}
          <span class="pf-section-badge">{suppliers().length}</span>
        </div>
        <div class="pf-card">
          <Show when={suppliers().length === 0}>
            <div class="pf-empty">
              <div class="pf-empty-icon">🚚</div>
              <p>{t("profile.suppliersEmpty")}</p>
            </div>
          </Show>
          <For each={suppliers()}>
            {(sup, i) => (
              <>
                <Show when={i() > 0}><div class="pf-divider"/></Show>
                <div class="pf-row">
                  <div class="pf-row-icon pf-icon-blue">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <rect x="1" y="3" width="15" height="13" rx="2" stroke="currentColor" stroke-width="2"/>
                      <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                      <circle cx="5.5" cy="18.5" r="2.5" stroke="currentColor" stroke-width="2"/>
                      <circle cx="18.5" cy="18.5" r="2.5" stroke="currentColor" stroke-width="2"/>
                    </svg>
                  </div>
                  <div class="pf-row-body">
                    <span class="pf-row-label">{sup.name}</span>
                    <span class="pf-row-val pf-small">{sup.phone || "Tanpa nomor telepon"}</span>
                  </div>
                  <button
                    type="button"
                    class="pf-row-action"
                    style="color: #b91c1c;"
                    onClick={() => handleRemoveSupplier(sup)}
                  >
                    Hapus
                  </button>
                </div>
              </>
            )}
          </For>
          <div class="pf-divider"/>
          <button type="button" class="pf-add-store-btn" onClick={() => setShowAddSupplierModal(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <line x1="12" y1="5" x2="12" y2="19" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              <line x1="5" y1="12" x2="19" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
            {t("profile.addSupplier")}
          </button>
        </div>
      </Show>

      {/* ── SECTION: INFO TOKO (Staff) ──────────────────────── */}
      <Show when={user()?.role === "staff"}>
        <div class="pf-section-label">{t("profile.assignedStoreInfo")}</div>
        <div class="pf-card">
          <div class="pf-row">
            <div class="pf-row-icon pf-icon-green">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
              </svg>
            </div>
            <div class="pf-row-body">
              <span class="pf-row-label">{t("profile.storeName")}</span>
              <span class="pf-row-val">{currentTokoName()}</span>
            </div>
          </div>
          <div class="pf-divider"/>
          <div class="pf-row">
            <div class="pf-row-icon pf-icon-orange">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2"/>
                <polyline points="12 6 12 12 16 14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </div>
            <div class="pf-row-body">
              <span class="pf-row-label">{t("profile.shiftAssigned")}</span>
              <span class="pf-row-val">{user()?.shift || "Pagi"}</span>
            </div>
          </div>
        </div>
      </Show>

      {/* ── SECTION: PREFERENSI ─────────────────────────────── */}
      <div class="pf-section-label">{t("profile.preferences")}</div>
      <div class="pf-card">
        <div
          class="pf-row pf-row-interactive"
          onClick={() => setShowLanguageModal(true)}
          role="button"
          tabIndex="0"
          title="Pilih Bahasa"
        >
          <div class="pf-row-icon pf-icon-purple">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2"/>
              <line x1="2" y1="12" x2="22" y2="12" stroke="currentColor" stroke-width="2"/>
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" stroke="currentColor" stroke-width="2"/>
            </svg>
          </div>
          <div class="pf-row-body">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
              <span class="pf-row-label">{t("profile.language")}</span>
              <span class="pf-change-lang-link">{t("profile.changeLanguage")}</span>
            </div>
            <span class="pf-row-val" style="display: flex; align-items: center; gap: 6px;">
              <span>{getLanguageOption(currentLang()).flag}</span>
              <strong>{getLanguageOption(currentLang()).nativeName}</strong>
            </span>
            <span style="font-size: 11px; color: #64748b; margin-top: 2px;">
              {t("profile.langSubtitle")}
            </span>
          </div>
          <span
            class={`pf-row-chip ${currentLang() === "id" ? "" : "pf-row-chip-active"}`}
          >
            {currentLang() === "id" ? t("profile.default") : t("profile.active")}
          </span>
        </div>
        <div class="pf-divider"/>
        <div class="pf-row">
          <div class="pf-row-icon pf-icon-orange">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="2" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
          </div>
          <div class="pf-row-body">
            <span class="pf-row-label">Tema Tampilan</span>
            <div class="pf-theme-pills">
              {(
                [
                  { id: "system", label: "Ikuti OS" },
                  { id: "light", label: "Terang" },
                  { id: "dark", label: "Gelap" },
                ] as const
              ).map((opt) => (
                <button
                  type="button"
                  class={`pf-theme-pill ${themePref() === opt.id ? "active" : ""}`}
                  onClick={() => {
                    setThemePref(opt.id);
                    setThemePreference(opt.id);
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div class="pf-divider"/>
        <div class="pf-row">
          <div class="pf-row-icon pf-icon-blue">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="2"/>
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </div>
          <div class="pf-row-body">
            <span class="pf-row-label">{t("profile.currency")}</span>
            <span class="pf-row-val">Rupiah (IDR)</span>
          </div>
          <span class="pf-row-chip">{t("profile.default")}</span>
        </div>
        <div class="pf-divider"/>
        <div class="pf-row">
          <div class="pf-row-icon pf-icon-green">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M18 20V10M12 20V4M6 20v-6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </div>
          <div class="pf-row-body">
            <span class="pf-row-label">{t("profile.version")}</span>
            <span class="pf-row-val pf-small">Warungku v0.1.0 · Build 2024</span>
          </div>
        </div>
      </div>

      {/* ── SECTION: MENU CEPAT ─────────────────────────────── */}
      <div class="pf-section-label">{t("profile.menu")}</div>
      <div class="pf-card pf-menu-card">
        <Show when={isOwnerAccess(user()?.role)}>
          <button class="pf-menu-row" onClick={() => navigate({ to: "/profile/staff" })}>
            <div class="pf-row-icon pf-icon-blue">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <circle cx="9" cy="7" r="4" stroke="currentColor" stroke-width="2"/>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </div>
            <div class="pf-row-body">
              <span class="pf-row-label">{t("profile.manageStaff")}</span>
              <span class="pf-row-val pf-small">{staffCount()} {t("profile.staffRegisteredAt")} {currentTokoName()}</span>
            </div>
            <svg class="pf-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M9 18l6-6-6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
          <div class="pf-divider"/>
          <button class="pf-menu-row" onClick={() => navigate({ to: "/profile/statistik" })}>
            <div class="pf-row-icon pf-icon-green">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <line x1="18" y1="20" x2="18" y2="10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <line x1="12" y1="20" x2="12" y2="4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <line x1="6" y1="20" x2="6" y2="14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </div>
            <div class="pf-row-body">
              <span class="pf-row-label">{t("profile.storeReports")}</span>
              <span class="pf-row-val pf-small">{t("profile.storeReportsDesc")}</span>
            </div>
            <svg class="pf-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M9 18l6-6-6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
          <div class="pf-divider"/>
        </Show>
        <button class="pf-menu-row" onClick={() => navigate({ to: "/profile/history" })}>
          <div class="pf-row-icon pf-icon-orange">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2"/>
              <polyline points="12 6 12 12 16 14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </div>
          <div class="pf-row-body">
            <span class="pf-row-label">
              {isOwnerAccess(user()?.role) ? t("profile.staffAuditLog") : t("profile.myActivityLog")}
            </span>
            <span class="pf-row-val pf-small">
              {isOwnerAccess(user()?.role) ? t("profile.staffAuditLogDesc") : t("profile.myActivityLogDesc")}
            </span>
          </div>
          <svg class="pf-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M9 18l6-6-6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>

      {/* ── KELUAR ──────────────────────────────────────────── */}
      <div class="pf-logout-wrap">
        <button class="pf-logout-btn" onClick={handleLogout}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            <polyline points="16 17 21 12 16 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <line x1="21" y1="12" x2="9" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
          {t("profile.logout")}
        </button>
      </div>

      {/* ═══ MODAL: Tambah Warung ═════════════════════════════ */}
      <Show when={showAddTokoModal()}>
        <div class="wb-modal-backdrop" onClick={() => setShowAddTokoModal(false)}>
          <form class="wb-modal-card" onClick={(e) => e.stopPropagation()} onSubmit={handleCreateToko}>
            <div class="wb-modal-header">
              <h3>{t("profile.newStoreTitle")}</h3>
              <button type="button" class="modal-close-btn" onClick={() => setShowAddTokoModal(false)}>✕</button>
            </div>
            <div class="inline-form">
              <div class="form-field-group">
                <label class="form-field-label">{t("profile.storeNameLabel")}</label>
                <input type="text" placeholder="cth: Toko Kelontong Berkah 2" value={newTokoName()} onInput={(e) => setNewTokoName(e.currentTarget.value)} required/>
              </div>
              <div class="form-field-group">
                <label class="form-field-label">{t("profile.storeAddressLabel")}</label>
                <input type="text" placeholder="cth: Jl. Raya Pasar Baru No. 15" value={newTokoAddress()} onInput={(e) => setNewTokoAddress(e.currentTarget.value)}/>
              </div>
              <div class="form-field-group">
                <label class="form-field-label">{t("profile.storePhoneLabel")}</label>
                <input type="tel" placeholder="0812-xxxx-xxxx" value={newTokoPhone()} onInput={(e) => setNewTokoPhone(e.currentTarget.value)}/>
              </div>
              <div class="role-feature-hint">
                <em>{t("profile.newStoreHint")}</em>
              </div>
            </div>
            <div class="wb-modal-footer">
              <button type="button" class="btn-secondary-sm" onClick={() => setShowAddTokoModal(false)}>{t("profile.cancel")}</button>
              <button type="submit" class="simpan-kasbon-btn" disabled={isSubmittingToko()}>
                {isSubmittingToko() ? t("profile.creatingStore") : t("profile.createAndActivateStore")}
              </button>
            </div>
          </form>
        </div>
      </Show>

      {/* ═══ MODAL: Edit Profil ═══════════════════════════════ */}
      <Show when={showEditProfileModal()}>
        <div class="wb-modal-backdrop" onClick={() => setShowEditProfileModal(false)}>
          <form class="wb-modal-card" onClick={(e) => e.stopPropagation()} onSubmit={handleSaveProfile}>
            <div class="wb-modal-header">
              <h3>{t("profile.editProfileTitle")}</h3>
              <button type="button" class="modal-close-btn" onClick={() => setShowEditProfileModal(false)}>✕</button>
            </div>
            <div class="inline-form">
              <div class="form-field-group">
                <label class="form-field-label">{t("profile.fullName")}</label>
                <input type="text" value={editFullname()} onInput={(e) => setEditFullname(e.currentTarget.value)} required/>
              </div>
              <div class="form-field-group">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                  <label class="form-field-label" style="margin-bottom: 0;">Email</label>
                  <button
                    type="button"
                    class="pf-row-action"
                    style="padding: 2px 8px; font-size: 11px;"
                    disabled={isLinkingGoogle()}
                    onClick={handleLinkGoogleEmail}
                  >
                    {isLinkingGoogle() ? "Mengarahkan..." : "Daftar via Google"}
                  </button>
                </div>
                <input type="email" placeholder="nama@gmail.com" value={editEmail()} onInput={(e) => setEditEmail(e.currentTarget.value)}/>
              </div>
              <div class="form-field-group">
                <label class="form-field-label">{t("profile.phone")}</label>
                <input type="tel" placeholder="0812-xxxx-xxxx" value={editPhone()} onInput={(e) => setEditPhone(e.currentTarget.value)}/>
              </div>
              <div class="form-field-group">
                <label class="form-field-label">{t("profile.shift")}</label>
                <select value={editShift()} onChange={(e) => setEditShift(e.currentTarget.value)}>
                  <option value="Full Time">{t("profile.shiftFullTime")}</option>
                  <option value="Pagi">{t("profile.shiftMorning")}</option>
                  <option value="Siang">{t("profile.shiftAfternoon")}</option>
                  <option value="Malam">{t("profile.shiftNight")}</option>
                </select>
              </div>
            </div>
            <div class="wb-modal-footer">
              <button type="button" class="btn-secondary-sm" onClick={() => setShowEditProfileModal(false)}>{t("profile.cancel")}</button>
              <button type="submit" class="simpan-kasbon-btn">{t("profile.save")}</button>
            </div>
          </form>
        </div>
      </Show>

      {/* ═══ MODAL: Ubah Username ═══════════════════════════════ */}
      <Show when={showEditUsernameModal()}>
        <div class="wb-modal-backdrop" onClick={() => setShowEditUsernameModal(false)}>
          <form class="wb-modal-card" onClick={(e) => e.stopPropagation()} onSubmit={handleSaveUsername}>
            <div class="wb-modal-header">
              <h3>Ubah Username</h3>
              <button type="button" class="modal-close-btn" onClick={() => setShowEditUsernameModal(false)}>✕</button>
            </div>
            <div class="inline-form">
              <div class="form-field-group">
                <label class="form-field-label">Username Baru *</label>
                <input
                  type="text"
                  placeholder="cth: ahmad123"
                  value={editUsernameVal()}
                  onInput={(e) => setEditUsernameVal(e.currentTarget.value)}
                  required
                />
                <span style="font-size: 11px; color: #64748b; margin-top: 4px; display: block;">
                  Gunakan 3–24 karakter (huruf kecil, angka, atau garis bawah _).
                </span>
              </div>
            </div>
            <div class="wb-modal-footer">
              <button type="button" class="btn-secondary-sm" onClick={() => setShowEditUsernameModal(false)}>{t("profile.cancel")}</button>
              <button type="submit" class="simpan-kasbon-btn" disabled={isSavingUsername()}>
                {isSavingUsername() ? "Menyimpan..." : t("profile.save")}
              </button>
            </div>
          </form>
        </div>
      </Show>

      {/* ═══ MODAL: Atur / Ubah Kata Sandi ══════════════════════ */}
      <Show when={showEditPasswordModal()}>
        <div class="wb-modal-backdrop" onClick={() => setShowEditPasswordModal(false)}>
          <form class="wb-modal-card" onClick={(e) => e.stopPropagation()} onSubmit={handleSavePassword}>
            <div class="wb-modal-header">
              <h3>Atur / Ubah Kata Sandi</h3>
              <button type="button" class="modal-close-btn" onClick={() => setShowEditPasswordModal(false)}>✕</button>
            </div>
            <div class="inline-form">
              <div class="form-field-group">
                <label class="form-field-label">Kata Sandi Baru *</label>
                <input
                  type={showPasswordText() ? "text" : "password"}
                  placeholder="Minimal 5 karakter"
                  value={editPasswordVal()}
                  onInput={(e) => setEditPasswordVal(e.currentTarget.value)}
                  required
                />
              </div>
              <div class="form-field-group">
                <label class="form-field-label">Ulangi Kata Sandi *</label>
                <input
                  type={showPasswordText() ? "text" : "password"}
                  placeholder="Ketik ulang kata sandi"
                  value={editConfirmPasswordVal()}
                  onInput={(e) => setEditConfirmPasswordVal(e.currentTarget.value)}
                  required
                />
              </div>
              <label style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: #475569; cursor: pointer;">
                <input
                  type="checkbox"
                  checked={showPasswordText()}
                  onChange={(e) => setShowPasswordText(e.currentTarget.checked)}
                />
                <span>Tampilkan kata sandi</span>
              </label>
            </div>
            <div class="wb-modal-footer">
              <button type="button" class="btn-secondary-sm" onClick={() => setShowEditPasswordModal(false)}>{t("profile.cancel")}</button>
              <button type="submit" class="simpan-kasbon-btn" disabled={isSavingPassword()}>
                {isSavingPassword() ? "Menyimpan..." : t("profile.save")}
              </button>
            </div>
          </form>
        </div>
      </Show>

      {/* ═══ MODAL: Pilih Bahasa Aplikasi ═══════════════════════ */}
      <Show when={showLanguageModal()}>
        <div class="wb-modal-backdrop" onClick={() => setShowLanguageModal(false)}>
          <div class="wb-modal-card" style="max-width: 440px;" onClick={(e) => e.stopPropagation()}>
            <div class="wb-modal-header">
              <div>
                <h3 style="margin: 0; font-size: 16px; font-weight: 700;">{t("profile.selectLanguage")}</h3>
                <span style="font-size: 12px; color: #64748b;">
                  {t("profile.selectLangSub")}
                </span>
              </div>
              <button type="button" class="modal-close-btn" onClick={() => setShowLanguageModal(false)}>✕</button>
            </div>

            <div class="lang-option-list">
              <For each={SUPPORTED_LANGUAGES}>
                {(lang) => {
                  const isSelected = () => currentLang() === lang.code;
                  return (
                    <button
                      type="button"
                      class={`lang-option-item ${isSelected() ? "active" : ""}`}
                      onClick={async () => {
                        setLanguage(lang.code);
                        setAppLanguage(lang.code);
                        setShowLanguageModal(false);
                        const usr = user();
                        if (usr) {
                          setCurrentUser({ ...usr, language: lang.code });
                          await updateUserProfile(usr.id, { language: lang.code });
                        }
                      }}
                    >
                      <div class="lang-option-left">
                        <span class="lang-flag">{lang.flag}</span>
                        <div class="lang-details">
                          <span class="lang-native-name">{lang.nativeName}</span>
                          <span class="lang-desc">{lang.description}</span>
                        </div>
                      </div>
                      <div class="lang-radio">
                        <Show when={isSelected()}>
                          <div class="lang-radio-check" />
                        </Show>
                      </div>
                    </button>
                  );
                }}
              </For>
            </div>

            <div class="wb-modal-footer" style="margin-top: 14px;">
              <button
                type="button"
                class="btn-secondary-sm"
                style="width: 100%;"
                onClick={() => setShowLanguageModal(false)}
              >
                {t("profile.close")}
              </button>
            </div>
          </div>
        </div>
      </Show>

      {/* ── MODAL: TAMBAH PEMASOK BARU ─────────────────────── */}
      <Show when={showAddSupplierModal()}>
        <div class="wb-modal-backdrop" onClick={() => setShowAddSupplierModal(false)}>
          <div class="wb-modal-card" onClick={(e) => e.stopPropagation()}>
            <div class="wb-modal-header">
              <h3>Tambah Pemasok / Agen Kulakan</h3>
              <button type="button" class="modal-close-btn" onClick={() => setShowAddSupplierModal(false)}>✕</button>
            </div>
            <form onSubmit={handleAddSupplier} class="wb-modal-body">
              <div class="form-field-group">
                <label class="form-field-label">Nama Pemasok / Agen *</label>
                <input
                  type="text"
                  placeholder="cth: Agen Telur Pak Slamet"
                  value={newSupplierName()}
                  onInput={(e) => setNewSupplierName(e.currentTarget.value)}
                  required
                />
              </div>
              <div class="form-field-group">
                <label class="form-field-label">Nomor Telepon / WA (Opsional)</label>
                <input
                  type="tel"
                  placeholder="0812-xxxx-xxxx"
                  value={newSupplierPhone()}
                  onInput={(e) => setNewSupplierPhone(e.currentTarget.value)}
                />
              </div>
              <div class="wb-modal-footer">
                <button type="button" class="btn-secondary-sm" onClick={() => setShowAddSupplierModal(false)}>
                  {t("profile.cancel")}
                </button>
                <button type="submit" class="simpan-kasbon-btn">
                  Simpan Pemasok
                </button>
              </div>
            </form>
          </div>
        </div>
      </Show>
    </div>
  );
}
