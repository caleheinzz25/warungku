use btleplug::platform::{Adapter, Peripheral};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::Mutex;
use uuid::Uuid;

// ── Active Printer Connection ───────────────────────────────────────

pub enum ActivePrinter {
    Ble {
        peripheral: Peripheral,
        write_char: Uuid,
    },
    #[cfg(target_os = "linux")]
    Rfcomm {
        fd: std::os::unix::io::RawFd,
        #[allow(dead_code)]
        device_name: String,
    },
}

// ── State Container ─────────────────────────────────────────────────

pub struct BtState {
    pub adapter: Option<Adapter>,
    pub found: HashMap<String, Peripheral>,       // id -> peripheral
    pub found_names: HashMap<String, String>,     // id -> display name
    pub connected: Option<ActivePrinter>,
}

pub type BtStateHandle = Arc<Mutex<BtState>>;

impl BtState {
    pub fn new() -> Self {
        Self {
            adapter: None,
            found: HashMap::new(),
            found_names: HashMap::new(),
            connected: None,
        }
    }
}

// ── DTO Types ───────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BtDevice {
    pub id: String,
    pub name: String,
}

// ── Helper: Extract 6-byte MAC Address from device ID ───────────────

pub fn extract_mac_address(id: &str) -> Option<[u8; 6]> {
    let cleaned: String = id
        .chars()
        .map(|c| if c == '_' || c == ':' || c == '-' { ':' } else { c })
        .collect();

    for part in cleaned.split(|c: char| !c.is_ascii_hexdigit() && c != ':') {
        let segs: Vec<&str> = part.split(':').filter(|s| s.len() == 2).collect();
        if segs.len() == 6 {
            let mut bytes = [0u8; 6];
            let mut valid = true;
            for (i, seg) in segs.iter().enumerate() {
                if let Ok(b) = u8::from_str_radix(seg, 16) {
                    bytes[i] = b;
                } else {
                    valid = false;
                    break;
                }
            }
            if valid {
                return Some(bytes);
            }
        }
    }
    None
}
