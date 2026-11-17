use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use chrono::{DateTime, Utc};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct Place {
    pub id: Uuid,
    pub name: String,
    pub description: String,
    pub category: String,
    pub latitude: f64,
    pub longitude: f64,
    pub what_to_visit: Option<String>,
    pub why_interesting: Option<String>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Deserialize)]
pub struct SearchQuery {
    pub lat: f64,
    pub lng: f64,
    pub radius_km: f64,
}

#[derive(Debug, Serialize)]
pub struct PlacesResponse {
    pub places: Vec<PlaceWithDistance>,
    pub total: i64,
}

#[derive(Debug, Serialize, FromRow)]
pub struct PlaceWithDistance {
    pub id: Uuid,
    pub name: String,
    pub description: String,
    pub category: String,
    pub latitude: f64,
    pub longitude: f64,
    pub what_to_visit: Option<String>,
    pub why_interesting: Option<String>,
    pub distance_km: f64,
}
