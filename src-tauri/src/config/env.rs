/**
 * Environment configuration loader and validator
 */

pub fn init_system_environment() {
    #[cfg(target_os = "linux")]
    {
        // Disable DMABUF renderer on Linux to prevent Wayland protocol errors (Error 71)
        std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");
    }

    // Load environment variables from .env file (current working dir or parent directory)
    if dotenvy::dotenv().is_err() {
        let _ = dotenvy::from_path("../.env");
    }
}

pub fn get_supabase_config() -> (String, String) {
    let url = std::env::var("SUPABASE_URL")
        .ok()
        .filter(|s| !s.trim().is_empty() && !s.contains("your-project"))
        .or_else(|| {
            option_env!("SUPABASE_URL")
                .map(|s| s.to_string())
                .filter(|s| !s.trim().is_empty() && !s.contains("your-project"))
        })
        .or_else(|| {
            // Auto-derive project URL if DATABASE_URL is set (e.g. postgres.project_ref:pass@...)
            std::env::var("DATABASE_URL").ok().and_then(|db_url| {
                if let Some(user_part) = db_url.split("://").nth(1)?.split('@').next() {
                    let user = user_part.split(':').next()?;
                    if let Some((_, project_ref)) = user.split_once('.') {
                        if !project_ref.is_empty() {
                            return Some(format!("https://{}.supabase.co", project_ref));
                        }
                    }
                }
                None
            })
        })
        .unwrap_or_else(|| "https://your-project.supabase.co".to_string());

    let anon_key = std::env::var("SUPABASE_ANON_KEY")
        .ok()
        .filter(|s| !s.trim().is_empty())
        .or_else(|| {
            option_env!("SUPABASE_ANON_KEY")
                .map(|s| s.to_string())
                .filter(|s| !s.trim().is_empty())
        })
        .unwrap_or_else(|| "your-anon-key".to_string());

    if anon_key == "your-anon-key" || anon_key.trim().is_empty() {
        eprintln!("\x1b[33m[Warungku WARNING]\x1b[0m SUPABASE_ANON_KEY belum diisi di file .env!");
        eprintln!("\x1b[33m[Warungku WARNING]\x1b[0m Harap masukkan publishable/anon key dari Supabase Dashboard -> Project Settings -> API.");
    }

    (url, anon_key)
}

pub fn get_jwt_secret() -> Vec<u8> {
    std::env::var("JWT_SECRET")
        .ok()
        .or_else(|| option_env!("JWT_SECRET").map(|s| s.to_string()))
        .unwrap_or_else(|| "warungku-fallback-super-secret-key-123456789".to_string())
        .into_bytes()
}
