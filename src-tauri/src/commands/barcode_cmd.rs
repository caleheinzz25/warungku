use std::time::Duration;

#[tauri::command]
pub async fn open_food_facts_fetch(barcode: String) -> Result<String, String> {
    let clean = barcode.trim();
    if clean.is_empty() {
        return Err("Barcode kosong".to_string());
    }

    let client = reqwest::Client::builder()
        .user_agent("WarungkuApp - Android - Version 1.0 (https://warungku.id)")
        .timeout(Duration::from_secs(12))
        .build()
        .map_err(|e| e.to_string())?;

    let fields = "code,product_name,product_name_id,product_name_en,generic_name,brands,brand_owner,categories,categories_tags,quantity,packaging,image_front_url,image_url,image_front_small_url,ingredients_text,stores";

    let mut candidates = vec![clean.to_string()];
    if clean.len() == 12 {
        candidates.push(format!("0{}", clean));
    } else if clean.len() == 13 && clean.starts_with('0') {
        candidates.push(clean[1..].to_string());
    }

    for cand in candidates {
        let urls = vec![
            format!("https://world.openfoodfacts.org/api/v2/product/{}.json?fields={}", cand, fields),
            format!("https://id.openfoodfacts.org/api/v2/product/{}.json?fields={}", cand, fields),
            format!("https://world.openfoodfacts.net/api/v2/product/{}.json?fields={}", cand, fields),
        ];

        for url in urls {
            if let Ok(res) = client.get(&url).send().await {
                if res.status().is_success() {
                    if let Ok(text) = res.text().await {
                        if text.contains("\"status\":1") || text.contains("\"status\":\"success\"") {
                            return Ok(text);
                        }
                    }
                }
            }
        }
    }

    Err("Produk tidak ditemukan di Open Food Facts".to_string())
}
