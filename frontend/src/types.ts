export interface PlaceCategory {
  id: string;
  label: string;
  icon: string;
  filters: Array<[string, string]>;
}

export interface Place {
  id: string;
  name: string;
  description: string;
  category: string;
  category_group?: string;
  category_label?: string;
  latitude: number;
  longitude: number;
  address?: string;
  website?: string;
  phone?: string;
  opening_hours?: string;
  wikipedia?: string;
  what_to_visit?: string;
  why_interesting?: string;
  osm_url?: string;
  source?: string;
  source_url?: string;
}

export interface PlaceWithDistance extends Place {
  distance_km: number;
}

export interface PlacesResponse {
  places: PlaceWithDistance[];
  total: number;
  source?: string;
  attribution?: string;
  warning?: string;
}

export interface SearchParams {
  lat: number;
  lng: number;
  radius_km: number;
  categories?: string[];
}
