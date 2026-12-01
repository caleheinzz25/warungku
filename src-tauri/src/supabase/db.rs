/**
 * Supabase DB Command Adapter (Backward Compatibility Layer)
 */

pub use crate::commands::supabase_cmd::{
    supabase_select,
    supabase_insert,
    supabase_update,
    supabase_delete,
    supabase_rpc,
};
pub use crate::services::supabase::resolver::resolve_table_and_schema;
