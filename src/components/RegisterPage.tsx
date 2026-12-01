import { createSignal, onMount, Show } from "solid-js";
import { Link, useNavigate } from "@tanstack/solid-router";
import { handleOAuthCallback, registerUser, startOAuthLogin } from "../services/database";
import { useKasbonStore } from "../store/kasbonStore";

export default function RegisterPage() {
  const navigate = useNavigate();
  const { setCurrentUser, showToast } = useKasbonStore();

  const [fullname, setFullname] = createSignal("");
  const [username, setUsername] = createSignal("");
  const [email, setEmail] = createSignal("");
  const [password, setPassword] = createSignal("");
  const [confirmPassword, setConfirmPassword] = createSignal("");
  const [showPassword, setShowPassword] = createSignal(false);
  const [showConfirmPassword, setShowConfirmPassword] = createSignal(false);

  const [errorMessage, setErrorMessage] = createSignal<string | null>(null);
  const [isLoading, setIsLoading] = createSignal(false);
  const [isOAuthLoading, setIsOAuthLoading] = createSignal(false);

  onMount(async () => {
    const res = await handleOAuthCallback();
    if (res.handled) {
      if (res.success && res.user) {
        setCurrentUser(res.user);
        showToast(`Selamat datang, ${res.user.fullname}!`);
        window.dispatchEvent(new CustomEvent("warungku-session-changed"));
        navigate({ to: "/beranda" });
      } else if (res.message) {
        setErrorMessage(res.message);
      }
    }
  });

  const handleGoogleRegister = async () => {
    setErrorMessage(null);
    setIsOAuthLoading(true);
    const resetTimer = setTimeout(() => {
      setIsOAuthLoading(false);
    }, 60000);
    const res = await startOAuthLogin("google", { redirectPath: "/register" });
    if (!res.success) {
      clearTimeout(resetTimer);
      setIsOAuthLoading(false);
      if (!res.cancelled) {
        setErrorMessage(res.message || "Gagal memulai pendaftaran dengan Google.");
      }
      return;
    }
    if (res.user) {
      clearTimeout(resetTimer);
      setIsOAuthLoading(false);
      setCurrentUser(res.user);
      showToast(`Selamat datang, ${res.user.fullname}!`);
      window.dispatchEvent(new CustomEvent("warungku-session-changed"));
      navigate({ to: "/beranda" });
    }
  };

  const handleRegister = async (e: Event) => {
    e.preventDefault();
    setErrorMessage(null);

    const fName = fullname().trim();
    const uName = username().trim().toLowerCase();
    const pass = password();
    const cPass = confirmPassword();
    const emailVal = email().trim().toLowerCase();

    if (!fName || !uName || !emailVal || !pass) {
      setErrorMessage("Nama lengkap, username, email, dan kata sandi wajib diisi.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      setErrorMessage("Format alamat email tidak valid.");
      return;
    }

    if (uName.length < 3) {
      setErrorMessage("Username minimal 3 karakter (huruf atau angka).");
      return;
    }

    if (pass.length < 5) {
      setErrorMessage("Kata sandi minimal 5 karakter.");
      return;
    }

    if (pass !== cPass) {
      setErrorMessage("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await registerUser({
        fullname: fName,
        username: uName,
        email: emailVal,
        password: pass,
        role: "pemilik",
      });

      if (res.success && res.user) {
        setCurrentUser(res.user);
        showToast(`Akun berhasil dibuat! Selamat datang, ${res.user.fullname}.`);
        window.dispatchEvent(new CustomEvent("warungku-session-changed"));
        navigate({ to: "/profile" });
      } else {
        setErrorMessage(res.message || "Pendaftaran gagal. Silakan coba lagi.");
      }
    } catch (err: any) {
      setErrorMessage(err?.message || "Terjadi kesalahan saat mendaftar akun.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div class="auth-page-container">
      {/* 1. HERO TOP BRANDING BANNER */}
      <header class="auth-hero-header">
        <div class="auth-brand-logo-wrap">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
            <path
              d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"
              stroke="#ffffff"
              stroke-width="2.2"
              stroke-linecap="round"
            />
            <circle cx="9" cy="7" r="4" stroke="#ffffff" stroke-width="2.2" />
            <line x1="19" y1="8" x2="19" y2="14" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" />
            <line x1="22" y1="11" x2="16" y2="11" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" />
          </svg>
        </div>
        <span class="auth-hero-pill">Pendaftaran Pengguna</span>
        <h1 class="auth-hero-title">Daftar Akun Baru</h1>
        <p class="auth-hero-subtitle">
          Buat akun untuk mulai mengelola keuangan, kasir, dan kasbon toko Anda
        </p>
      </header>

      {/* 2. WHITE CURVED BOTTOM SHEET FORM */}
      <section class="auth-sheet-card">
        <div class="auth-sheet-title-row">
          <h2 class="auth-sheet-title">Lengkapi Data Anda</h2>
          <p class="auth-sheet-sub">Daftar cepat dengan Google atau isi formulir di bawah ini</p>
        </div>

        <button
          type="button"
          class="auth-oauth-btn"
          onClick={handleGoogleRegister}
          disabled={isOAuthLoading() || isLoading()}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
            />
          </svg>
          <span>{isOAuthLoading() ? "Mengarahkan ke Google..." : "Daftar / Masuk dengan Google"}</span>
        </button>

        <div class="auth-divider">
          <span>atau daftar manual</span>
        </div>

        {/* Error Alert */}
        <Show when={errorMessage()}>
          {(msg) => (
            <div class="auth-alert-error">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" class="shrink-0">
                <circle cx="12" cy="12" r="10" stroke="#b91c1c" stroke-width="2" />
                <line x1="12" y1="8" x2="12" y2="12" stroke="#b91c1c" stroke-width="2" stroke-linecap="round" />
                <circle cx="12" cy="16" r="1" fill="#b91c1c" />
              </svg>
              <span>{msg()}</span>
            </div>
          )}
        </Show>

        <form class="auth-form" onSubmit={handleRegister}>
          <div class="form-field-group">
            <label class="form-field-label">Nama Lengkap *</label>
            <div class="auth-input-wrap">
              <input
                type="text"
                placeholder="cth: Ahmad Fauzi"
                value={fullname()}
                onInput={(e) => setFullname(e.currentTarget.value)}
                autocomplete="name"
                required
              />
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
            <div class="form-field-group">
              <label class="form-field-label">Username *</label>
              <div class="auth-input-wrap">
                <input
                  type="text"
                  placeholder="ahmad123"
                  value={username()}
                  onInput={(e) => setUsername(e.currentTarget.value)}
                  autocomplete="username"
                  required
                />
              </div>
            </div>

            <div class="form-field-group">
              <label class="form-field-label">Email *</label>
              <div class="auth-input-wrap">
                <input
                  type="email"
                  placeholder="ahmad@gmail.com"
                  value={email()}
                  onInput={(e) => setEmail(e.currentTarget.value)}
                  autocomplete="email"
                  required
                />
              </div>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
            <div class="form-field-group">
              <label class="form-field-label">Kata Sandi *</label>
              <div class="auth-input-wrap">
                <input
                  type={showPassword() ? "text" : "password"}
                  placeholder="Min 5 digit"
                  value={password()}
                  onInput={(e) => setPassword(e.currentTarget.value)}
                  autocomplete="new-password"
                  required
                />
                <button
                  type="button"
                  class="auth-toggle-pass-btn"
                  onClick={() => setShowPassword(!showPassword())}
                  aria-label="Toggle password"
                >
                  <Show
                    when={showPassword()}
                    fallback={
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" stroke-width="2" />
                        <circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="2" />
                      </svg>
                    }
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" stroke="currentColor" stroke-width="2" />
                      <line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" stroke-width="2" />
                    </svg>
                  </Show>
                </button>
              </div>
            </div>

            <div class="form-field-group">
              <label class="form-field-label">Ulangi Sandi *</label>
              <div class="auth-input-wrap">
                <input
                  type={showConfirmPassword() ? "text" : "password"}
                  placeholder="Ketik ulang"
                  value={confirmPassword()}
                  onInput={(e) => setConfirmPassword(e.currentTarget.value)}
                  autocomplete="new-password"
                  required
                />
                <button
                  type="button"
                  class="auth-toggle-pass-btn"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword())}
                  aria-label="Toggle confirm password"
                >
                  <Show
                    when={showConfirmPassword()}
                    fallback={
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" stroke-width="2" />
                        <circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="2" />
                      </svg>
                    }
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" stroke="currentColor" stroke-width="2" />
                      <line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" stroke-width="2" />
                    </svg>
                  </Show>
                </button>
              </div>
            </div>
          </div>

          {/* Info hint */}
          <div class="auth-info-card">
            <p class="auth-info-text">
              Pembuatan toko dan staf kasir dapat dilakukan dengan mudah di halaman <strong>Profil</strong> setelah masuk.
            </p>
          </div>

          <button
            type="submit"
            class="auth-submit-btn"
            disabled={isLoading()}
          >
            {isLoading() ? (
              <span class="auth-loading-spinner">
                <svg class="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" stroke-dasharray="32" stroke-linecap="round" />
                </svg>
                <span>Mendaftarkan Akun...</span>
              </span>
            ) : (
              <span class="auth-btn-content">
                <span>Daftar Akun Sekarang</span>
              </span>
            )}
          </button>
        </form>

        {/* Footer Link */}
        <div class="auth-card-footer">
          <span>Sudah memiliki akun?</span>
          <Link to="/login" class="auth-link-bold">
            Masuk di Sini
          </Link>
        </div>

        {/* Security Trust Badge */}
        <div class="auth-security-badge">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span>Tersimpan aman &amp; terenkripsi di cloud</span>
        </div>
      </section>
    </div>
  );
}
