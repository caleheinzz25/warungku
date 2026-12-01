/**
 * Bluetooth Module Adapter (Backward Compatibility Layer)
 * Mengalihkan seluruh ekspor ke modul-modul modular di `crate::services::printer` dan `crate::commands::printer_cmd`
 */

pub use crate::services::printer::*;
pub use crate::commands::printer_cmd::*;
