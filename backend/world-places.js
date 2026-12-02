import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { localizeRussianPlace } from './russian-localization.js';

const rows = JSON.parse(gunzipSync(readFileSync(new URL('../data/world-places.json.gz', import.meta.url))).toString('utf8'));
const russianNames = JSON.parse(readFileSync(new URL('../data/geonames-ru.json', import.meta.url), 'utf8'));
const russianSources = JSON.parse(readFileSync(new URL('../data/geonames-ru-sources.json', import.meta.url), 'utf8'));
const byLatitude = new Map();
const byId = new Map();

for (const row of rows) {
  const band = Math.floor(row[2]);
  if (!byLatitude.has(band)) byLatitude.set(band, []);
  byLatitude.get(band).push(row);
  byId.set(row[0], row);
}

const countryNames = new Intl.DisplayNames(['ru'], { type: 'region' });
const groups = {
  'Музей': 'museums',
  'Культурный центр': 'culture', 'Театр': 'culture', 'Библиотека': 'culture',
  'Религиозный объект': 'religious',
  'Замок или дворец': 'architecture', 'Башня': 'architecture', 'Маяк': 'architecture',
  'Парк или сад': 'nature', 'Природная территория': 'nature',
  'Водопад': 'nature', 'Пещера': 'nature', 'Вулкан': 'nature',
  'Источник': 'nature', 'Горная вершина': 'nature',
  'Парк развлечений': 'recreation', 'Зоопарк': 'recreation',
};

function toPlace([id, name, latitude, longitude, category, country, importedRussianName]) {
  const countryName = /^[A-Z]{2}$/.test(country) ? countryNames.of(country) : '';
  const place = {
    id: `geonames-${id}`, name, latitude, longitude, category,
    description: countryName ? `${category} · ${countryName}` : category,
    category_group: groups[category] || 'landmarks',
    source: 'GeoNames',
    source_url: `https://www.geonames.org/${id}/`,
  };
  if (country !== 'RU') return place;
  const [russianName, alternateId] = importedRussianName ?? russianNames[id] ?? [];
  const supplemental = russianSources[id];
  return localizeRussianPlace(place, {
    country,
    russianName: russianName || supplemental?.name,
    nameSource: alternateId ? `GeoNames ru (alternateNameId ${alternateId})` : supplemental?.source,
    russianDescription: supplemental?.description,
    descriptionSource: supplemental?.source,
    originalDescription: null,
  });
}

export function* nearbyWorldPlaces(latitude, longitude, radius, distance) {
  // A spherical radius of 1 km covers less than 1/110 of a degree of latitude.
  const latitudeSpan = radius / 110;
  for (let band = Math.floor(latitude - latitudeSpan); band <= Math.floor(latitude + latitudeSpan); band++) {
    for (const row of byLatitude.get(band) ?? []) {
      if (distance(latitude, longitude, row[2], row[3]) <= radius) yield toPlace(row);
    }
  }
}

export function getWorldPlace(id) {
  if (!/^geonames-\d+$/.test(id)) return null;
  const row = byId.get(Number(id.slice('geonames-'.length)));
  return row ? toPlace(row) : null;
}
