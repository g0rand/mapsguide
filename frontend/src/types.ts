export interface Place {
  id: string;
  name: string;
  description: string;
  category: string;
  latitude: number;
  longitude: number;
  what_to_visit?: string;
  why_interesting?: string;
}

export interface PlaceWithDistance extends Place {
  distance_km: number;
}

export interface PlacesResponse {
  places: PlaceWithDistance[];
  total: number;
}

export interface SearchParams {
  lat: number;
  lng: number;
  radius_km: number;
}
