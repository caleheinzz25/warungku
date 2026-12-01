/**
 * Resolves PostgreSQL schema and table endpoint.
 * - If table is "warungku.barang", returns ("warungku", "barang").
 * - If table is "barang", falls back to SUPABASE_SCHEMA env var (or "warungku").
 */
pub fn resolve_table_and_schema(table: &str) -> (String, String) {
    let default_schema = std::env::var("SUPABASE_SCHEMA")
        .ok()
        .or_else(|| option_env!("SUPABASE_SCHEMA").map(|s| s.to_string()))
        .unwrap_or_else(|| "warungku".to_string());

    if let Some((schema, tbl)) = table.split_once('.') {
        (schema.to_string(), tbl.to_string())
    } else {
        (default_schema, table.to_string())
    }
}
