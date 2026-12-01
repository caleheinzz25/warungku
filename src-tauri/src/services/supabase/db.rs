use std::collections::HashMap;
use serde_json::Value;
use super::client::SupabaseClient;
use super::resolver::resolve_table_and_schema;

pub async fn execute_select(
    client: &SupabaseClient,
    table: &str,
    query: Option<HashMap<String, String>>,
    user_token: Option<&str>,
) -> Result<Value, String> {
    let (schema, endpoint) = resolve_table_and_schema(table);
    println!("\x1b[34m[Warungku DB]\x1b[0m SELECT schema='{}' table='{}' query={:?}", schema, endpoint, query);

    let url = format!("{}/rest/v1/{}", client.url, endpoint);
    let headers = client.build_headers(user_token, &schema, false, false);

    let mut request = client.client.get(&url).headers(headers);

    if let Some(params) = query {
        request = request.query(&params);
    }

    let response = request.send().await.map_err(|e| {
        eprintln!("\x1b[31m[Warungku DB CONNECTION ERROR]\x1b[0m SELECT table='{}' error={}", table, e);
        e.to_string()
    })?;

    let status = response.status();
    let text = response.text().await.map_err(|e| e.to_string())?;

    if status.is_success() {
        println!("\x1b[32m[Warungku DB SUCCESS]\x1b[0m SELECT table='{}' status={} response_len={}", table, status, text.len());
        serde_json::from_str(&text).map_err(|e| format!("Failed to parse response: {}", e))
    } else {
        eprintln!("\x1b[31m[Warungku DB ERROR]\x1b[0m SELECT table='{}' status={} body={}", table, status, text);
        Err(format!("Supabase error ({}): {}", status, text))
    }
}

pub async fn execute_insert(
    client: &SupabaseClient,
    table: &str,
    body: &Value,
    user_token: Option<&str>,
) -> Result<Value, String> {
    let (schema, endpoint) = resolve_table_and_schema(table);
    println!("\x1b[34m[Warungku DB]\x1b[0m INSERT schema='{}' table='{}' body={}", schema, endpoint, body);

    let url = format!("{}/rest/v1/{}", client.url, endpoint);
    let headers = client.build_headers(user_token, &schema, true, true);

    let response = client.client
        .post(&url)
        .headers(headers)
        .json(body)
        .send()
        .await
        .map_err(|e| {
            eprintln!("\x1b[31m[Warungku DB CONNECTION ERROR]\x1b[0m INSERT table='{}' error={}", table, e);
            e.to_string()
        })?;

    let status = response.status();
    let text = response.text().await.map_err(|e| e.to_string())?;

    if status.is_success() {
        println!("\x1b[32m[Warungku DB SUCCESS]\x1b[0m INSERT table='{}' status={}", table, status);
        serde_json::from_str(&text).map_err(|e| format!("Failed to parse response: {}", e))
    } else {
        eprintln!("\x1b[31m[Warungku DB ERROR]\x1b[0m INSERT table='{}' status={} body={}", table, status, text);
        Err(format!("Supabase error ({}): {}", status, text))
    }
}

pub async fn execute_update(
    client: &SupabaseClient,
    table: &str,
    query: &HashMap<String, String>,
    body: &Value,
    user_token: Option<&str>,
) -> Result<Value, String> {
    let (schema, endpoint) = resolve_table_and_schema(table);
    println!("\x1b[34m[Warungku DB]\x1b[0m UPDATE schema='{}' table='{}' query={:?} body={}", schema, endpoint, query, body);

    if query.is_empty() {
        return Err("Update query filters cannot be empty".to_string());
    }

    let url = format!("{}/rest/v1/{}", client.url, endpoint);
    let headers = client.build_headers(user_token, &schema, true, true);

    let response = client.client
        .patch(&url)
        .headers(headers)
        .query(query)
        .json(body)
        .send()
        .await
        .map_err(|e| {
            eprintln!("\x1b[31m[Warungku DB CONNECTION ERROR]\x1b[0m UPDATE table='{}' error={}", table, e);
            e.to_string()
        })?;

    let status = response.status();
    let text = response.text().await.map_err(|e| e.to_string())?;

    if status.is_success() {
        println!("\x1b[32m[Warungku DB SUCCESS]\x1b[0m UPDATE table='{}' status={}", table, status);
        serde_json::from_str(&text).map_err(|e| format!("Failed to parse response: {}", e))
    } else {
        eprintln!("\x1b[31m[Warungku DB ERROR]\x1b[0m UPDATE table='{}' status={} body={}", table, status, text);
        Err(format!("Supabase error ({}): {}", status, text))
    }
}

pub async fn execute_delete(
    client: &SupabaseClient,
    table: &str,
    query: &HashMap<String, String>,
    user_token: Option<&str>,
) -> Result<Value, String> {
    let (schema, endpoint) = resolve_table_and_schema(table);
    println!("\x1b[34m[Warungku DB]\x1b[0m DELETE schema='{}' table='{}' query={:?}", schema, endpoint, query);

    if query.is_empty() {
        return Err("Delete query filters cannot be empty".to_string());
    }

    let url = format!("{}/rest/v1/{}", client.url, endpoint);
    let headers = client.build_headers(user_token, &schema, false, true);

    let response = client.client
        .delete(&url)
        .headers(headers)
        .query(query)
        .send()
        .await
        .map_err(|e| {
            eprintln!("\x1b[31m[Warungku DB CONNECTION ERROR]\x1b[0m DELETE table='{}' error={}", table, e);
            e.to_string()
        })?;

    let status = response.status();
    let text = response.text().await.map_err(|e| e.to_string())?;

    if status.is_success() {
        println!("\x1b[32m[Warungku DB SUCCESS]\x1b[0m DELETE table='{}' status={}", table, status);
        serde_json::from_str(&text).map_err(|e| format!("Failed to parse response: {}", e))
    } else {
        eprintln!("\x1b[31m[Warungku DB ERROR]\x1b[0m DELETE table='{}' status={} body={}", table, status, text);
        Err(format!("Supabase error ({}): {}", status, text))
    }
}

pub async fn execute_rpc(
    client: &SupabaseClient,
    function_name: &str,
    params: &Value,
    user_token: Option<&str>,
) -> Result<Value, String> {
    let (schema, func_endpoint) = resolve_table_and_schema(function_name);
    println!("\x1b[34m[Warungku RPC]\x1b[0m schema='{}' function='{}'", schema, func_endpoint);

    let url = format!("{}/rest/v1/rpc/{}", client.url, func_endpoint);
    let headers = client.build_headers(user_token, &schema, true, false);

    let response = client.client
        .post(&url)
        .headers(headers)
        .json(params)
        .send()
        .await
        .map_err(|e| {
            eprintln!("\x1b[31m[Warungku RPC CONNECTION ERROR]\x1b[0m function='{}' error={}", function_name, e);
            e.to_string()
        })?;

    let status = response.status();
    let text = response.text().await.map_err(|e| e.to_string())?;

    if status.is_success() {
        println!("\x1b[32m[Warungku RPC SUCCESS]\x1b[0m function='{}' status={}", function_name, status);
        serde_json::from_str(&text).map_err(|e| format!("Failed to parse response: {}", e))
    } else {
        eprintln!("\x1b[31m[Warungku RPC ERROR]\x1b[0m function='{}' status={} body={}", function_name, status, text);
        Err(format!("Supabase error ({}): {}", status, text))
    }
}
