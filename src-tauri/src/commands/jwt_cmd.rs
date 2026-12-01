use serde_json::Value;
use crate::services::supabase::token::{generate_token, verify_token};

#[tauri::command]
pub fn generate_user_jwt(
    id: String,
    role: String,
    username: String,
    fullname: String,
    toko_id: String,
    toko_name: String,
    email: Option<String>,
) -> Result<String, String> {
    generate_token(id, role, username, fullname, toko_id, toko_name, email)
}

#[tauri::command]
pub fn verify_user_jwt(token: String) -> Result<Value, String> {
    verify_token(&token)
}
