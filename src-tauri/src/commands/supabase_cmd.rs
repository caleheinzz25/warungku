use std::collections::HashMap;
use serde_json::Value;
use tauri::State;
use crate::services::supabase::{
    client::SupabaseClient,
    db::{execute_select, execute_insert, execute_update, execute_delete, execute_rpc},
    auth::{execute_auth_signup, execute_auth_signin},
};

#[tauri::command]
pub async fn supabase_select(
    client_state: State<'_, SupabaseClient>,
    table: String,
    query: Option<HashMap<String, String>>,
    user_token: Option<String>,
) -> Result<Value, String> {
    execute_select(&client_state, &table, query, user_token.as_deref()).await
}

#[tauri::command]
pub async fn supabase_insert(
    client_state: State<'_, SupabaseClient>,
    table: String,
    body: Value,
    user_token: Option<String>,
) -> Result<Value, String> {
    execute_insert(&client_state, &table, &body, user_token.as_deref()).await
}

#[tauri::command]
pub async fn supabase_update(
    client_state: State<'_, SupabaseClient>,
    table: String,
    query: HashMap<String, String>,
    body: Value,
    user_token: Option<String>,
) -> Result<Value, String> {
    execute_update(&client_state, &table, &query, &body, user_token.as_deref()).await
}

#[tauri::command]
pub async fn supabase_delete(
    client_state: State<'_, SupabaseClient>,
    table: String,
    query: HashMap<String, String>,
    user_token: Option<String>,
) -> Result<Value, String> {
    execute_delete(&client_state, &table, &query, user_token.as_deref()).await
}

#[tauri::command]
pub async fn supabase_rpc(
    client_state: State<'_, SupabaseClient>,
    function_name: String,
    params: Value,
    user_token: Option<String>,
) -> Result<Value, String> {
    execute_rpc(&client_state, &function_name, &params, user_token.as_deref()).await
}

#[tauri::command]
pub async fn supabase_auth_sign_up(
    client_state: State<'_, SupabaseClient>,
    email: String,
    password: String,
) -> Result<Value, String> {
    execute_auth_signup(&client_state, email, password).await
}

#[tauri::command]
pub async fn supabase_auth_sign_in(
    client_state: State<'_, SupabaseClient>,
    email: String,
    password: String,
) -> Result<Value, String> {
    execute_auth_signin(&client_state, email, password).await
}
