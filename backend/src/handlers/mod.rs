use axum::{
    extract::{Path, Query, State},
    Json,
};
use uuid::Uuid;
use serde::Deserialize;

use crate::{
    models::{Place, SearchQuery, PlacesResponse, PlaceWithDistance},
    error::AppError,
    AppState,
    db,
};

#[derive(Deserialize)]
pub struct PlacesQueryParams {
    pub lat: f64,
    pub lng: f64,
    pub radius_km: f64,
}

pub async fn get_places(
    State(state): State<AppState>,
    Query(params): Query<PlacesQueryParams>,
) -> Result<Json<PlacesResponse>, AppError> {
    // Validate parameters
    if params.lat < -90.0 || params.lat > 90.0 {
        return Err(AppError::InvalidParameters(
            "Latitude must be between -90 and 90".to_string(),
        ));
    }

    if params.lng < -180.0 || params.lng > 180.0 {
        return Err(AppError::InvalidParameters(
            "Longitude must be between -180 and 180".to_string(),
        ));
    }

    if params.radius_km <= 0.0 || params.radius_km > 1000.0 {
        return Err(AppError::InvalidParameters(
            "Radius must be between 0 and 1000 km".to_string(),
        ));
    }

    let places = db::search_places_by_radius(
        &state.db,
        params.lat,
        params.lng,
        params.radius_km,
    )
    .await?;

    let total = places.len() as i64;

    Ok(Json(PlacesResponse { places, total }))
}

pub async fn get_place_by_id(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<Json<Place>, AppError> {
    let place = db::get_place_by_id(&state.db, id).await?;
    Ok(Json(place))
}
