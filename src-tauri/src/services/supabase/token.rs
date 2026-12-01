use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::time::{SystemTime, UNIX_EPOCH};
use jsonwebtoken::{encode, decode, Header, Validation, EncodingKey, DecodingKey};
use crate::config::get_jwt_secret;

#[derive(Debug, Serialize, Deserialize)]
pub struct Claims {
    pub sub: String,       // user_id
    pub role: String,      // Always "authenticated" for Supabase PostgREST
    pub user_role: String, // The actual app role (admin, pemilik, staff)
    pub username: String,
    pub fullname: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub email: Option<String>,
    pub toko_id: String,   // Current selected store ID
    pub toko_name: String, // Current selected store name
    pub exp: usize,        // expiration timestamp
}

pub fn generate_token(
    id: String,
    role: String,
    username: String,
    fullname: String,
    toko_id: String,
    toko_name: String,
    email: Option<String>,
) -> Result<String, String> {
    let current_time = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|e| e.to_string())?
        .as_secs() as usize;

    // Expire in 7 days (7 * 24 * 60 * 60 seconds)
    let exp = current_time + (7 * 24 * 60 * 60);

    let claims = Claims {
        sub: id,
        role: "authenticated".to_string(),
        user_role: role,
        username,
        fullname,
        email,
        toko_id,
        toko_name,
        exp,
    };

    let secret = get_jwt_secret();
    encode(
        &Header::default(),
        &claims,
        &EncodingKey::from_secret(&secret),
    )
    .map_err(|e| format!("Failed to generate JWT: {}", e))
}

pub fn verify_token(token: &str) -> Result<Value, String> {
    let secret = get_jwt_secret();
    let validation = Validation::default();

    let token_data = decode::<Claims>(
        token,
        &DecodingKey::from_secret(&secret),
        &validation,
    )
    .map_err(|e| format!("Invalid or expired token: {}", e))?;

    serde_json::to_value(token_data.claims)
        .map_err(|e| format!("Failed to serialize claims: {}", e))
}
