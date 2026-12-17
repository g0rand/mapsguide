import categories from '../../place-categories.json';
import { placeCategory } from './placeCategory';
import type { PlaceWithDistance } from './types';

export const resultCategories = [...categories, { id: 'other', label: 'Другое' }];
export interface ResultFilters {
  query: string;
  category: string;
  sort: 'distance' | 'name';
}
export const defaultFilters: ResultFilters = { query: '', category: '', sort: 'distance' };
export const defaultArea = { lat: 55.7539, lng: 37.6208, radius: 5 };
const russianNames = new Intl.Collator('ru', { sensitivity: 'base', numeric: true });

function normalize(text: string) {
  return text.toLocaleLowerCase('ru').replace(/ё/g, 'е').trim();
}

export function filterResults(places: PlaceWithDistance[], filters: ResultFilters) {
  const query = normalize(filters.query);
  return places.filter(place => {
    if (filters.category && placeCategory(place).id !== filters.category) return false;
    return !query || normalize(place.name).includes(query) ||
      normalize(place.localization?.original_name ?? '').includes(query);
  }).sort((a, b) => filters.sort === 'name'
    ? russianNames.compare(a.name, b.name) || a.distance_km - b.distance_km
    : a.distance_km - b.distance_km || russianNames.compare(a.name, b.name));
}

export function readSharedSearch(search: string) {
  const params = new URLSearchParams(search);
  const number = (key: string) => params.get(key)?.trim() ? Number(params.get(key)) : NaN;
  const lat = number('lat'), lng = number('lng'), radius = number('radius');
  if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && radius >= 0.5 &&
      radius <= 50 && Number.isInteger(radius * 2))) return null;
  const category = params.get('category');
  const filters: ResultFilters = {
    query: (params.get('q') ?? '').slice(0, 120),
    category: resultCategories.find(item => item.id === category)?.id ?? '',
    sort: params.get('sort') === 'name' ? 'name' : 'distance',
  };
  return { area: { lat, lng, radius }, filters };
}

export function searchLink(page: URL, area: typeof defaultArea, filters: ResultFilters) {
  const url = new URL(page.pathname, page.origin);
  url.searchParams.set('lat', String(area.lat));
  url.searchParams.set('lng', String(area.lng));
  url.searchParams.set('radius', String(area.radius));
  if (filters.query) url.searchParams.set('q', filters.query);
  if (filters.category) url.searchParams.set('category', filters.category);
  if (filters.sort === 'name') url.searchParams.set('sort', filters.sort);
  return url.href;
}
