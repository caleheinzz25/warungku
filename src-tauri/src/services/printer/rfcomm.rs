use std::collections::HashMap;
use super::types::BtDevice;

#[cfg(target_os = "linux")]
#[repr(C)]
pub struct SockaddrRc {
    pub rc_family: libc::sa_family_t,
    pub rc_bdaddr: [u8; 6],
    pub rc_channel: u8,
}

#[cfg(target_os = "linux")]
pub fn connect_rfcomm_socket(mac: [u8; 6], channel: u8) -> Result<std::os::unix::io::RawFd, String> {
    unsafe {
        // AF_BLUETOOTH = 31, SOCK_STREAM = 1, BTPROTO_RFCOMM = 3
        let fd = libc::socket(31, libc::SOCK_STREAM, 3);
        if fd < 0 {
            return Err("Gagal membuat socket Bluetooth di sistem Linux.".to_string());
        }

        // Set timeout 5s
        let tv = libc::timeval {
            tv_sec: 5,
            tv_usec: 0,
        };
        libc::setsockopt(
            fd,
            libc::SOL_SOCKET,
            libc::SO_SNDTIMEO,
            &tv as *const _ as *const libc::c_void,
            std::mem::size_of::<libc::timeval>() as libc::socklen_t,
        );
        libc::setsockopt(
            fd,
            libc::SOL_SOCKET,
            libc::SO_RCVTIMEO,
            &tv as *const _ as *const libc::c_void,
            std::mem::size_of::<libc::timeval>() as libc::socklen_t,
        );

        // In sockaddr_rc, bdaddr is in little-endian order (reversed)
        let addr = SockaddrRc {
            rc_family: 31,
            rc_bdaddr: [mac[5], mac[4], mac[3], mac[2], mac[1], mac[0]],
            rc_channel: channel,
        };

        let res = libc::connect(
            fd,
            &addr as *const _ as *const libc::sockaddr,
            std::mem::size_of::<SockaddrRc>() as libc::socklen_t,
        );

        if res == 0 {
            Ok(fd)
        } else {
            let err = std::io::Error::last_os_error();
            libc::close(fd);
            Err(format!("RFCOMM channel {} gagal: {}", channel, err))
        }
    }
}

pub fn scan_paired_linux_devices() -> (HashMap<String, String>, Vec<BtDevice>) {
    #[allow(unused_mut)]
    let mut names = HashMap::new();
    #[allow(unused_mut)]
    let mut devices = Vec::new();

    #[cfg(target_os = "linux")]
    {
        if let Ok(output) = std::process::Command::new("bluetoothctl")
            .arg("devices")
            .output()
        {
            if let Ok(text) = String::from_utf8(output.stdout) {
                for line in text.lines() {
                    // Line format: "Device 86:67:7A:B1:96:86 RPP02"
                    let parts: Vec<&str> = line.split_whitespace().collect();
                    if parts.len() >= 3 && parts[0] == "Device" {
                        let mac = parts[1];
                        let name = parts[2..].join(" ");
                        let id = format!("hci0/dev_{}", mac.replace(':', "_"));
                        names.insert(id.clone(), name.clone());
                        devices.push(BtDevice { id, name });
                    }
                }
            }
        }
    }

    (names, devices)
}

#[cfg(target_os = "linux")]
pub fn print_raw_rfcomm(fd: std::os::unix::io::RawFd, data: &[u8]) -> Result<(), String> {
    let mut total_written = 0;
    while total_written < data.len() {
        let to_write = &data[total_written..];
        let n = unsafe {
            libc::write(
                fd,
                to_write.as_ptr() as *const libc::c_void,
                to_write.len(),
            )
        };
        if n < 0 {
            let err = std::io::Error::last_os_error();
            return Err(format!("Gagal cetak ke printer Bluetooth: {}", err));
        }
        total_written += n as usize;
    }
    Ok(())
}

#[cfg(target_os = "linux")]
pub fn check_rfcomm_connected(fd: std::os::unix::io::RawFd) -> bool {
    let mut error: libc::c_int = 0;
    let mut len = std::mem::size_of::<libc::c_int>() as libc::socklen_t;
    let res = unsafe {
        libc::getsockopt(
            fd,
            libc::SOL_SOCKET,
            libc::SO_ERROR,
            &mut error as *mut _ as *mut libc::c_void,
            &mut len,
        )
    };
    res == 0 && error == 0
}
