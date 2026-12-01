pub mod config;
pub mod services;
pub mod commands;

// Module adapters for backwards compatibility
pub mod supabase;
pub mod bluetooth;

use std::sync::Arc;
use tokio::sync::Mutex;
use crate::config::{init_system_environment, get_supabase_config};
use crate::services::supabase::SupabaseClient;
use crate::services::printer::{BtState, BtStateHandle};

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // 1. Initialize OS environment variables and .env configs
    init_system_environment();

    // 2. Resolve Supabase configurations
    let (supabase_url, supabase_anon_key) = get_supabase_config();
    let supabase_client = SupabaseClient::new(supabase_url, supabase_anon_key);

    // 3. Initialize Shared Bluetooth Hardware State
    let bt_state: BtStateHandle = Arc::new(Mutex::new(BtState::new()));

    // 4. Construct Tauri Application
    #[allow(unused_mut)]
    let mut builder = tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(supabase_client)
        .manage(bt_state);

    #[cfg(any(target_os = "android", target_os = "ios"))]
    {
        builder = builder.plugin(tauri_plugin_barcode_scanner::init());
    }

    // 5. Register modular IPC command handlers
    builder
        .invoke_handler(tauri::generate_handler![
            greet,
            // Supabase Database CRUD & RPC
            commands::supabase_select,
            commands::supabase_insert,
            commands::supabase_update,
            commands::supabase_delete,
            commands::supabase_rpc,
            // Supabase Authentication & Session Tokens
            commands::supabase_auth_sign_up,
            commands::supabase_auth_sign_in,
            commands::generate_user_jwt,
            commands::verify_user_jwt,
            // Bluetooth Thermal Printer
            commands::bt_scan_printers,
            commands::bt_connect_printer,
            commands::bt_print_raw,
            commands::bt_disconnect_printer,
            commands::bt_is_connected,
            commands::bt_pair_printer,
            // External Barcode Lookup
            commands::open_food_facts_fetch,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
