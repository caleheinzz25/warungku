#[derive(Clone)]
pub struct SupabaseClient {
    pub url: String,
    pub anon_key: String,
    pub client: reqwest::Client,
}

impl SupabaseClient {
    pub fn new(url: String, anon_key: String) -> Self {
        let clean_url = url.trim_end_matches('/').to_string();
        println!("\x1b[32m[Warungku Supabase]\x1b[0m Initialized with API URL: {}", clean_url);
        Self {
            url: clean_url,
            anon_key,
            client: reqwest::Client::new(),
        }
    }

    /// Build baseline Supabase authorization headers
    pub fn get_headers(&self, _user_token: Option<&str>) -> reqwest::header::HeaderMap {
        let mut headers = reqwest::header::HeaderMap::new();

        if let Ok(val) = reqwest::header::HeaderValue::from_str(&self.anon_key) {
            headers.insert("apikey", val);
        }

        // Always send the valid Supabase key as Bearer token to prevent 401 Unauthorized
        if let Ok(val) = reqwest::header::HeaderValue::from_str(&format!("Bearer {}", self.anon_key)) {
            headers.insert("Authorization", val);
        }

        headers
    }

    /// Build customized PostgREST request headers including schema profiles and preferences
    pub fn build_headers(
        &self,
        user_token: Option<&str>,
        schema: &str,
        with_content_type: bool,
        prefer_representation: bool,
    ) -> reqwest::header::HeaderMap {
        let mut headers = self.get_headers(user_token);

        if with_content_type {
            headers.insert(
                reqwest::header::CONTENT_TYPE,
                reqwest::header::HeaderValue::from_static("application/json"),
            );
        }

        if prefer_representation {
            headers.insert(
                "Prefer",
                reqwest::header::HeaderValue::from_static("return=representation"),
            );
        }

        if !schema.is_empty() && schema != "public" {
            if let Ok(val) = reqwest::header::HeaderValue::from_str(schema) {
                headers.insert("Accept-Profile", val.clone());
                if with_content_type {
                    headers.insert("Content-Profile", val);
                }
            }
        }

        headers
    }
}
