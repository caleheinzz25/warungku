use btleplug::api::{Central, Manager as _, Peripheral as _, ScanFilter, WriteType};
use btleplug::platform::{Adapter, Manager, Peripheral};
use std::collections::HashMap;
use std::time::Duration;
use uuid::Uuid;
use super::types::BtDevice;

pub fn printer_char_uuids() -> Vec<Uuid> {
    vec![
        // Generic write char
        Uuid::parse_str("00002af1-0000-1000-8000-00805f9b34fb").unwrap(),
        // NUS TX (write)
        Uuid::parse_str("6e400002-b5a3-f393-e0a9-e50e24dcca9e").unwrap(),
        Uuid::parse_str("000018f1-0000-1000-8000-00805f9b34fb").unwrap(),
        Uuid::parse_str("0000ff02-0000-1000-8000-00805f9b34fb").unwrap(),
        // HM-10 write
        Uuid::parse_str("0000ffe1-0000-1000-8000-00805f9b34fb").unwrap(),
        // STAAR write
        Uuid::parse_str("bef8d6c9-9c21-4c9e-b632-bd58c1009f9f").unwrap(),
    ]
}

pub async fn scan_ble_devices() -> Result<(Option<Adapter>, HashMap<String, Peripheral>, HashMap<String, String>, Vec<BtDevice>), String> {
    let mut found_map = HashMap::new();
    let mut found_names = HashMap::new();
    let mut devices = Vec::new();

    let manager = Manager::new().await.map_err(|e| e.to_string())?;
    let adapters = manager.adapters().await.map_err(|e| e.to_string())?;

    if let Some(adapter) = adapters.into_iter().next() {
        if adapter.start_scan(ScanFilter::default()).await.is_ok() {
            tokio::time::sleep(Duration::from_secs(3)).await;
            adapter.stop_scan().await.ok();

            if let Ok(peripherals) = adapter.peripherals().await {
                for p in peripherals {
                    let props = p.properties().await.ok().flatten();
                    let name = props
                        .as_ref()
                        .and_then(|p| p.local_name.clone())
                        .unwrap_or_else(|| "Unknown".to_string());

                    let id = p.id().to_string();
                    found_map.insert(id.clone(), p);
                    found_names.insert(id.clone(), name.clone());

                    if !devices.iter().any(|d: &BtDevice| d.id == id) {
                        devices.push(BtDevice { id, name });
                    }
                }
            }

            return Ok((Some(adapter), found_map, found_names, devices));
        }
    }

    Ok((None, found_map, found_names, devices))
}

pub async fn connect_ble_peripheral(
    peripheral: &Peripheral,
    fallback_name: String,
) -> Result<(Uuid, String), String> {
    peripheral
        .connect()
        .await
        .map_err(|e| format!("Gagal konek BLE: {e}"))?;

    peripheral
        .discover_services()
        .await
        .map_err(|e| format!("Gagal discover services: {e}"))?;

    let chars = peripheral.characteristics();
    let printer_chars = printer_char_uuids();

    let mut write_uuid: Option<Uuid> = None;

    for known in &printer_chars {
        if let Some(c) = chars.iter().find(|c| &c.uuid == known) {
            if c.properties.contains(btleplug::api::CharPropFlags::WRITE)
                || c.properties.contains(btleplug::api::CharPropFlags::WRITE_WITHOUT_RESPONSE)
            {
                write_uuid = Some(c.uuid);
                break;
            }
        }
    }

    if write_uuid.is_none() {
        for c in &chars {
            if c.properties.contains(btleplug::api::CharPropFlags::WRITE)
                || c.properties.contains(btleplug::api::CharPropFlags::WRITE_WITHOUT_RESPONSE)
            {
                write_uuid = Some(c.uuid);
                break;
            }
        }
    }

    let write_uuid = write_uuid.ok_or("Tidak ada karakteristik tulis ditemukan di printer BLE.")?;

    let props = peripheral.properties().await.ok().flatten();
    let name = props
        .and_then(|p| p.local_name)
        .unwrap_or(fallback_name);

    Ok((write_uuid, name))
}

pub async fn print_raw_ble(
    peripheral: &Peripheral,
    write_char: &Uuid,
    data: &[u8],
) -> Result<(), String> {
    let chars = peripheral.characteristics();
    let characteristic = chars
        .iter()
        .find(|c| &c.uuid == write_char)
        .ok_or("Karakteristik BLE tidak tersedia.")?;

    let write_type = if characteristic
        .properties
        .contains(btleplug::api::CharPropFlags::WRITE_WITHOUT_RESPONSE)
    {
        WriteType::WithoutResponse
    } else {
        WriteType::WithResponse
    };

    const CHUNK: usize = 512;
    for chunk in data.chunks(CHUNK) {
        peripheral
            .write(characteristic, chunk, write_type)
            .await
            .map_err(|e| format!("Gagal kirim data: {e}"))?;
        tokio::time::sleep(Duration::from_millis(40)).await;
    }

    Ok(())
}
