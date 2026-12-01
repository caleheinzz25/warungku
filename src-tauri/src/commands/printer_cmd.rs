use tauri::State;
use crate::services::printer::{
    types::{ActivePrinter, BtDevice, BtStateHandle},
    ble::{scan_ble_devices, connect_ble_peripheral, print_raw_ble},
    rfcomm::scan_paired_linux_devices,
    pairing::pair_and_trust_device,
};
#[cfg(target_os = "linux")]
use crate::services::printer::{
    types::extract_mac_address,
    rfcomm::{connect_rfcomm_socket, print_raw_rfcomm, check_rfcomm_connected},
};

/// Scan for nearby Bluetooth printers (both BLE & paired Classic SPP devices).
#[tauri::command]
pub async fn bt_scan_printers(state: State<'_, BtStateHandle>) -> Result<Vec<BtDevice>, String> {
    // 1. Query paired classic devices on Linux via bluetoothctl
    let (mut found_names, mut result) = scan_paired_linux_devices();

    // 2. Scan BLE devices via btleplug
    let (adapter_opt, ble_found_map, ble_names, ble_devices) = scan_ble_devices().await.unwrap_or_default();

    for (id, name) in ble_names {
        found_names.insert(id, name);
    }

    for dev in ble_devices {
        if !result.iter().any(|d| d.id == dev.id) {
            result.push(dev);
        }
    }

    let mut guard = state.lock().await;
    guard.found = ble_found_map;
    guard.found_names = found_names;
    if let Some(adapter) = adapter_opt {
        guard.adapter = Some(adapter);
    }

    Ok(result)
}

/// Connect to a specific printer by its ID (supports both Classic RFCOMM SPP & BLE GATT).
#[tauri::command]
pub async fn bt_connect_printer(
    device_id: String,
    state: State<'_, BtStateHandle>,
) -> Result<String, String> {
    let mut guard = state.lock().await;

    // Disconnect any existing connection first
    if let Some(active) = guard.connected.take() {
        match active {
            ActivePrinter::Ble { peripheral, .. } => {
                use btleplug::api::Peripheral as _;
                peripheral.disconnect().await.ok();
            }
            #[cfg(target_os = "linux")]
            ActivePrinter::Rfcomm { fd, .. } => unsafe {
                libc::close(fd);
            },
        }
    }

    let device_name = guard
        .found_names
        .get(&device_id)
        .cloned()
        .unwrap_or_else(|| "RPP02 Thermal Printer".to_string());

    // ── 1. Try Classic Bluetooth RFCOMM (SPP) on Linux ──────────────────────
    #[cfg(target_os = "linux")]
    if let Some(mac) = extract_mac_address(&device_id) {
        println!(
            "\x1b[34m[Bluetooth]\x1b[0m Attempting RFCOMM connection to MAC {:02X}:{:02X}:{:02X}:{:02X}:{:02X}:{:02X} (Channel 1)",
            mac[0], mac[1], mac[2], mac[3], mac[4], mac[5]
        );
        match connect_rfcomm_socket(mac, 1) {
            Ok(fd) => {
                println!("\x1b[32m[Bluetooth]\x1b[0m RFCOMM connected successfully!");
                guard.connected = Some(ActivePrinter::Rfcomm {
                    fd,
                    device_name: device_name.clone(),
                });
                return Ok(device_name);
            }
            Err(e) => {
                println!("\x1b[33m[Bluetooth]\x1b[0m RFCOMM channel 1 failed: {}, trying channel 2...", e);
                if let Ok(fd) = connect_rfcomm_socket(mac, 2) {
                    println!("\x1b[32m[Bluetooth]\x1b[0m RFCOMM connected on channel 2!");
                    guard.connected = Some(ActivePrinter::Rfcomm {
                        fd,
                        device_name: device_name.clone(),
                    });
                    return Ok(device_name);
                }
            }
        }
    }

    // ── 2. Fallback to BLE GATT connection via btleplug ─────────────────────
    let peripheral = guard
        .found
        .get(&device_id)
        .cloned()
        .ok_or("Perangkat tidak ditemukan di daftar scan BLE.")?;

    let (write_uuid, name) = connect_ble_peripheral(&peripheral, device_name).await?;

    guard.connected = Some(ActivePrinter::Ble {
        peripheral,
        write_char: write_uuid,
    });

    Ok(name)
}

/// Send raw ESC/POS bytes to the connected printer.
#[tauri::command]
pub async fn bt_print_raw(
    data: Vec<u8>,
    state: State<'_, BtStateHandle>,
) -> Result<(), String> {
    let guard = state.lock().await;

    match guard.connected.as_ref() {
        Some(ActivePrinter::Ble { peripheral, write_char }) => {
            print_raw_ble(peripheral, write_char, &data).await
        }
        #[cfg(target_os = "linux")]
        Some(ActivePrinter::Rfcomm { fd, .. }) => {
            print_raw_rfcomm(*fd, &data)
        }
        None => Err("Printer belum terhubung.".to_string()),
    }
}

/// Disconnect from the current printer.
#[tauri::command]
pub async fn bt_disconnect_printer(state: State<'_, BtStateHandle>) -> Result<(), String> {
    let mut guard = state.lock().await;
    if let Some(active) = guard.connected.take() {
        match active {
            ActivePrinter::Ble { peripheral, .. } => {
                use btleplug::api::Peripheral as _;
                peripheral.disconnect().await.ok();
            }
            #[cfg(target_os = "linux")]
            ActivePrinter::Rfcomm { fd, .. } => unsafe {
                libc::close(fd);
            },
        }
    }
    Ok(())
}

/// Check if printer is still connected.
#[tauri::command]
pub async fn bt_is_connected(state: State<'_, BtStateHandle>) -> Result<bool, String> {
    let guard = state.lock().await;
    match guard.connected.as_ref() {
        Some(ActivePrinter::Ble { peripheral, .. }) => {
            use btleplug::api::Peripheral as _;
            Ok(peripheral.is_connected().await.unwrap_or(false))
        }
        #[cfg(target_os = "linux")]
        Some(ActivePrinter::Rfcomm { fd, .. }) => {
            Ok(check_rfcomm_connected(*fd))
        }
        None => Ok(false),
    }
}

/// Pair and trust a Bluetooth device using PIN (defaults to "0000" or "1234").
#[tauri::command]
pub async fn bt_pair_printer(device_id: String, pin: Option<String>) -> Result<(), String> {
    pair_and_trust_device(&device_id, pin).await
}
