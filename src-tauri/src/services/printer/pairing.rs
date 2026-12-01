#[cfg(target_os = "linux")]
use super::types::extract_mac_address;

pub async fn pair_and_trust_device(device_id: &str, pin: Option<String>) -> Result<(), String> {
    let pin_val = pin.unwrap_or_else(|| "0000".to_string());

    #[cfg(target_os = "linux")]
    {
        let mac_str = if let Some(mac) = extract_mac_address(device_id) {
            format!(
                "{:02X}:{:02X}:{:02X}:{:02X}:{:02X}:{:02X}",
                mac[0], mac[1], mac[2], mac[3], mac[4], mac[5]
            )
        } else {
            device_id.to_string()
        };

        // Automate pairing and trust via bluetoothctl interactive commands
        let mut child = std::process::Command::new("bluetoothctl")
            .stdin(std::process::Stdio::piped())
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null())
            .spawn()
            .map_err(|e| format!("Gagal menjalankan bluetoothctl: {}", e))?;

        if let Some(mut stdin) = child.stdin.take() {
            use std::io::Write;
            let cmds = format!(
                "agent on\ndefault-agent\npair {}\n{}\ntrust {}\nquit\n",
                mac_str, pin_val, mac_str
            );
            stdin.write_all(cmds.as_bytes()).ok();
        }

        tokio::time::sleep(std::time::Duration::from_millis(1500)).await;
        child.kill().ok();
        Ok(())
    }

    #[cfg(not(target_os = "linux"))]
    {
        let _ = (device_id, pin_val);
        Ok(())
    }
}
