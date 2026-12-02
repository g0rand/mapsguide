import { createRequire } from 'node:module';
import { localizeRussianPlace } from './russian-localization.js';

const require = createRequire(import.meta.url);
const PLACE_CATEGORIES = require('../place-categories.json');
const DEFAULT_OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];
const OVERPASS_ENDPOINTS = process.env.OVERPASS_ENDPOINTS
  ? process.env.OVERPASS_ENDPOINTS.split(',').map((endpoint) => endpoint.trim()).filter(Boolean)
  : DEFAULT_OVERPASS_ENDPOINTS;

const ALL_CATEGORY_IDS = PLACE_CATEGORIES.map(({ id }) => id);
const CATEGORY_GROUPS = Object.fromEntries(
  PLACE_CATEGORIES.map(({ id, label, filters }) => [id, { label, filters }])
);

const CATEGORY_LABELS = {
  attraction: 'Достопримечательность',
  museum: 'Музей',
  gallery: 'Галерея',
  aquarium: 'Океанариум',
  planetarium: 'Планетарий',
  viewpoint: 'Смотровая площадка',
  zoo: 'Зоопарк',
  theme_park: 'Парк аттракционов',
  artwork: 'Объект искусства',
  monument: 'Памятник',
  memorial: 'Мемориал',
  castle: 'Замок',
  ruins: 'Руины',
  archaeological_site: 'Археологический объект',
  wayside_shrine: 'Святилище',
  house: 'Историческое здание',
  city_gate: 'Городские ворота',
  fort: 'Крепость',
  manor: 'Усадьба',
  palace: 'Дворец',
  church: 'Церковь',
  cathedral: 'Собор',
  chapel: 'Часовня',
  mosque: 'Мечеть',
  synagogue: 'Синагога',
  temple: 'Храм',
  monastery: 'Монастырь',
  place_of_worship: 'Храм или религиозное место',
  arts_centre: 'Дом культуры',
  theatre: 'Театр',
  cinema: 'Кинотеатр',
  library: 'Библиотека',
  community_centre: 'Культурный центр',
  events_venue: 'Площадка мероприятий',
  conference_centre: 'Конгресс-центр',
  exhibition_centre: 'Выставочный центр',
  music_venue: 'Музыкальная площадка',
  public_bath: 'Общественная баня',
  park: 'Парк',
  garden: 'Сад',
  nature_reserve: 'Природный заповедник',
  peak: 'Вершина',
  cave_entrance: 'Пещера',
  hot_spring: 'Термальный источник',
  spring: 'Источник',
  waterfall: 'Водопад',
  beach: 'Пляж',
  picnic_site: 'Место для пикника',
  stadium: 'Стадион',
  sports_centre: 'Спортивный центр',
  swimming_pool: 'Бассейн',
  fitness_centre: 'Фитнес-центр',
  pitch: 'Спортивная площадка',
  golf_course: 'Поле для гольфа',
  ice_rink: 'Каток',
  horse_riding: 'Конный клуб',
  bicycle_rental: 'Прокат велосипедов',
  water_park: 'Аквапарк',
  marina: 'Марина',
  miniature_golf: 'Мини-гольф',
  bowling_alley: 'Боулинг',
  nightclub: 'Ночной клуб',
  restaurant: 'Ресторан',
  cafe: 'Кафе',
  bar: 'Бар',
  marketplace: 'Рынок',
  fountain: 'Фонтан',
  lighthouse: 'Маяк',
  obelisk: 'Обелиск',
  water_tower: 'Водонапорная башня',
  windmill: 'Ветряная мельница',
};

const CATEGORY_GROUP_LABELS = Object.fromEntries(
  PLACE_CATEGORIES.map(({ id, label }) => [id, label])
);

function normalizeCategories(categories) {
  if (categories === undefined) return ALL_CATEGORY_IDS;
  const values = Array.isArray(categories) ? categories : [categories];
  return [...new Set(values.filter((category) => ALL_CATEGORY_IDS.includes(category)))];
}

function tagMatches(tags, key, expression) {
  const value = tags[key];
  return typeof value === 'string' && new RegExp(`^(?:${expression})$`).test(value);
}

function matchesGroup(tags, groupId) {
  return CATEGORY_GROUPS[groupId].filters.some(([key, expression]) => tagMatches(tags, key, expression));
}

function getCategoryGroup(tags) {
  if (tags.tourism === 'museum' || tags.tourism === 'gallery' || tags.tourism === 'aquarium' || tags.tourism === 'planetarium') {
    return 'museums';
  }
  const priority = ['religious', 'culture', 'nature', 'sports', 'recreation', 'architecture', 'landmarks'];
  return priority.find((groupId) => matchesGroup(tags, groupId)) || 'landmarks';
}

const QUERY = (lat, lng, radiusMeters, selectedGroups) => {
  const filters = selectedGroups.flatMap((group) => CATEGORY_GROUPS[group].filters);
  const selectors = filters.map(([key, values]) =>
    `  nwr(around:${radiusMeters},${lat},${lng})[~"^name(:ru|:en)?$"~"."]["${key}"~"^(?:${values})$"];`
  );

  return `
[out:json][timeout:4];
(
${selectors.join('\n')}
)->.places;
.places out center tags;
area["ISO3166-1"="RU"]["admin_level"="2"]->.russia;
nwr.places(area.russia);
out ids;
`;
};

function getCoordinates(element) {
  const lat = Number(element.lat ?? element.center?.lat);
  const lng = Number(element.lon ?? element.center?.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

function distanceKm(lat1, lng1, lat2, lng2) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const dLat = radians(lat2 - lat1);
  const dLng = radians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getCategory(tags) {
  const feature = tags.tourism || tags.historic || tags.amenity || tags.leisure || tags.natural ||
    tags.building || tags.man_made;
  if (tags.historic) return CATEGORY_LABELS[tags.historic] || 'Историческое место';
  if (tags.amenity === 'place_of_worship') {
    return CATEGORY_LABELS[tags.religion] || CATEGORY_LABELS[tags.building] || 'Религиозное место';
  }
  if (tags.building && CATEGORY_LABELS[tags.building]) return CATEGORY_LABELS[tags.building];
  return CATEGORY_LABELS[feature] || 'Достопримечательность';
}

function getDescription(tags, category) {
  const parts = [tags.description, tags['description:ru']];
  if (tags.cuisine) parts.push(`Кухня: ${tags.cuisine}`);
  if (tags.leisure === 'park' && tags.dog === 'yes') parts.push('Можно с собаками');
  return parts.find((value) => typeof value === 'string' && value.trim())?.trim() || `${category} на OpenStreetMap`;
}

function getAddress(tags) {
  const street = tags['addr:street'] || tags['addr:place'];
  const house = tags['addr:housenumber'];
  if (street && house) return `${street}, ${house}`;
  return street || house || tags['addr:full'] || '';
}

function toPlace(element, center, radiusKm, russianIds) {
  const tags = element.tags || {};
  const russianName = tags['name:ru']?.trim();
  const russianDescription = tags['description:ru']?.trim();
  const name = tags.name?.trim() || russianName || tags['name:en']?.trim();
  const coordinates = getCoordinates(element);
  if (!name || !coordinates) return null;

  const distance = distanceKm(center.lat, center.lng, coordinates.lat, coordinates.lng);
  if (distance > radiusKm) return null;

  const categoryGroup = getCategoryGroup(tags);
  const category = getCategory(tags);
  const id = `${element.type}/${element.id}`;
  const place = {
    id,
    name,
    description: getDescription(tags, category),
    category,
    category_group: categoryGroup,
    category_label: CATEGORY_GROUP_LABELS[categoryGroup],
    latitude: coordinates.lat,
    longitude: coordinates.lng,
    distance_km: Math.round(distance * 100) / 100,
    address: getAddress(tags),
    website: tags.website || tags['contact:website'] || '',
    phone: tags.phone || tags['contact:phone'] || '',
    opening_hours: tags.opening_hours || '',
    wikipedia: tags.wikipedia || '',
    osm_url: `https://www.openstreetmap.org/${element.type}/${element.id}`,
  };
  const country = russianIds.has(id) || tags['addr:country']?.toUpperCase() === 'RU' ? 'RU' : undefined;
  if (!country && !russianName && !russianDescription) return place;
  return localizeRussianPlace({ ...place, source: 'OpenStreetMap' }, {
    country,
    russianName,
    russianDescription,
    originalDescription: tags.description ?? null,
    nameSource: 'OpenStreetMap name:ru',
    descriptionSource: 'OpenStreetMap description:ru',
  });
}

export async function searchAttractions({ lat, lng, radiusKm, categories, fetchImpl = fetch }) {
  const selectedGroups = normalizeCategories(categories);
  if (selectedGroups.length === 0) return [];

  const query = QUERY(lat, lng, Math.round(radiusKm * 1000), selectedGroups);
  let lastError;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const response = await fetchImpl(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          'User-Agent': 'MapsGuide/0.1 (OpenStreetMap Overpass API client)',
          Accept: 'application/json',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(2500),
      });

      if (!response.ok) {
        throw new Error(`Overpass API error: ${response.status}`);
      }

      const data = await response.json();
      const elements = data.elements || [];
      // Only the second Overpass output lists IDs without tags.
      const russianIds = new Set(elements.filter((element) => !element.tags)
        .map(({ type, id }) => `${type}/${id}`));
      const seen = new Set();
      return elements.filter((element) => element.tags)
        .map((element) => toPlace(element, { lat, lng }, radiusKm, russianIds))
        .filter((place) => {
          if (!place || seen.has(place.id)) return false;
          seen.add(place.id);
          return true;
        })
        .sort((a, b) => a.distance_km - b.distance_km);
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error('Overpass API is unavailable');
}
