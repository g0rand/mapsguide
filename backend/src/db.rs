use sqlx::PgPool;
use uuid::Uuid;

use crate::{
    models::{Place, PlaceWithDistance},
    error::AppError,
};

pub async fn get_place_by_id(pool: &PgPool, id: Uuid) -> Result<Place, AppError> {
    let place = sqlx::query_as::<_, Place>(
        "SELECT id, name, description, category, latitude, longitude, what_to_visit, why_interesting, created_at FROM places WHERE id = $1"
    )
    .bind(id)
    .fetch_optional(pool)
    .await?;

    place.ok_or(AppError::NotFound)
}

pub async fn search_places_by_radius(
    pool: &PgPool,
    lat: f64,
    lng: f64,
    radius_km: f64,
) -> Result<Vec<PlaceWithDistance>, AppError> {
    let places = sqlx::query_as::<_, PlaceWithDistance>(
        r#"
        SELECT
            id,
            name,
            description,
            category,
            latitude,
            longitude,
            what_to_visit,
            why_interesting,
            ROUND(
                (6371 * acos(
                    cos(radians($1)) * cos(radians(latitude)) *
                    cos(radians(longitude) - radians($2)) +
                    sin(radians($1)) * sin(radians(latitude))
                ))::numeric,
                2
            )::float8 as distance_km
        FROM places
        WHERE
            (6371 * acos(
                cos(radians($1)) * cos(radians(latitude)) *
                cos(radians(longitude) - radians($2)) +
                sin(radians($1)) * sin(radians(latitude))
            )) <= $3
        ORDER BY distance_km ASC
        "#
    )
    .bind(lat)
    .bind(lng)
    .bind(radius_km)
    .fetch_all(pool)
    .await?;

    Ok(places)
}
