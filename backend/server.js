import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';
import { createRequire } from 'node:module';
import { getWorldPlace, nearbyWorldPlaces } from './world-places.js';
import { searchAttractions } from './places.js';

const require = createRequire(import.meta.url);
const PLACE_CATEGORIES = require('../place-categories.json');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Data file path
const dataFilePath = path.join(__dirname, '..', 'places.json');

// Initialize places data
function initializeData() {
  const defaultPlaces = [
    {
      id: 1,
      name: 'Красная площадь',
      description: 'Историческая площадь в центре Москвы',
      category: 'Исторический памятник',
      category_group: 'landmarks',
      latitude: 55.7539,
      longitude: 37.6208,
      what_to_visit: 'Храм Василия Блаженного, Мавзолей Ленина, Кремлёвская стена',
      why_interesting: 'Одна из самых известных площадей в мире с уникальной архитектурой'
    },
    {
      id: 2,
      name: 'Храм Василия Блаженного',
      description: 'Культовое сооружение с характерными разноцветными луковичными куполами',
      category: 'Религиозный памятник',
      latitude: 55.7527,
      longitude: 37.6233,
      what_to_visit: 'Внутренние камеры, выставки',
      why_interesting: 'Уникальный архитектурный стиль, объект всемирного наследия ЮНЕСКО'
    },
    {
      id: 3,
      name: 'Московский Кремль',
      description: 'Историческое укреплённое сооружение',
      category: 'Исторический памятник',
      latitude: 55.7485,
      longitude: 37.6172,
      what_to_visit: 'Соборы, дворцы, арсенал',
      why_interesting: 'Центр российской власти, 5 веков истории'
    },
    {
      id: 4,
      name: 'Третьяковская галерея',
      description: 'Крупнейший художественный музей',
      category: 'Музей',
      latitude: 55.7425,
      longitude: 37.6196,
      what_to_visit: 'Коллекция русского искусства с XI века по наши дни',
      why_interesting: 'Крупнейшая в мире коллекция русского искусства'
    },
    {
      id: 5,
      name: 'Государственный музей изобразительных искусств имени А.С. Пушкина',
      description: 'Музей изящных искусств',
      category: 'Музей',
      latitude: 55.7425,
      longitude: 37.6062,
      what_to_visit: 'Европейское искусство, египетские древности, современные выставки',
      why_interesting: 'Один из лучших художественных музеев России'
    },
    {
      id: 6,
      name: 'Московский государственный университет',
      description: 'Главный кампус с площадкой для наблюдения',
      category: 'Образовательное учреждение',
      latitude: 55.7386,
      longitude: 37.5295,
      what_to_visit: 'Смотровая площадка, экскурсия по кампусу',
      why_interesting: 'Панорамный вид Москвы, сталинская архитектура'
    },
    {
      id: 7,
      name: 'Большой театр',
      description: 'Знаменитый театр оперы и балета',
      category: 'Развлечения',
      latitude: 55.7555,
      longitude: 37.6201,
      what_to_visit: 'Представления балета и оперы',
      why_interesting: 'Всемирно известные представления и историческое место'
    },
    {
      id: 8,
      name: 'ГУМ',
      description: 'Исторический торговый комплекс',
      category: 'Торговля',
      latitude: 55.7542,
      longitude: 37.6221,
      what_to_visit: 'Магазины, рестораны, выставки',
      why_interesting: 'Красивая советская архитектура с современным торговым центром'
    },
    {
      id: 9,
      name: 'Парк Победы',
      description: 'Крупный мемориальный парк',
      category: 'Парк',
      latitude: 55.7353,
      longitude: 37.5031,
      what_to_visit: 'Музей ВОВ, памятник, сады',
      why_interesting: 'Спокойное мемориальное пространство с панорамным видом на город'
    },
    {
      id: 10,
      name: 'Парк культуры и отдыха имени М. Горького',
      description: 'Популярный общественный парк',
      category: 'Парк',
      latitude: 55.7317,
      longitude: 37.5975,
      what_to_visit: 'Пешеходные дорожки, кафе, сезонные мероприятия',
      why_interesting: 'Зелёное пространство с культурными мероприятиями и развлечениями'
    },
    {
      id: 11,
      name: 'Храм Христа Спасителя',
      description: 'Крупнейший православный кафедральный собор',
      category: 'Религиозный памятник',
      latitude: 55.7436,
      longitude: 37.5959,
      what_to_visit: 'Внутреннее убранство, смотровая галерея',
      why_interesting: 'Великолепный белый мраморный собор с видом на реку Москву'
    },
    {
      id: 12,
      name: 'Патриаршие пруды',
      description: 'Живописный городской пруд',
      category: 'Парк',
      latitude: 55.7629,
      longitude: 37.5952,
      what_to_visit: 'Прогулка вокруг пруда, скамейки, уличные кафе',
      why_interesting: 'Тихий оазис в городе, литературное значение'
    },
    {
      id: 13,
      name: 'Измайловский Кремль',
      description: 'Восстановленный деревянный кремль',
      category: 'Исторический памятник',
      latitude: 55.7944,
      longitude: 37.7767,
      what_to_visit: 'Музейные экспонаты, ремесленные лавки, церкви',
      why_interesting: 'Уникальная деревянная архитектура и ремесленный рынок'
    },
    {
      id: 14,
      name: 'Оружейная палата',
      description: 'Музей сокровищ Кремля',
      category: 'Музей',
      latitude: 55.7476,
      longitude: 37.6151,
      what_to_visit: 'Королевские регалии, оружие, кареты, украшения',
      why_interesting: 'Бесценная коллекция русских императорских артефактов'
    },
    {
      id: 15,
      name: 'Новодевичий монастырь',
      description: 'Исторический женский монастырь',
      category: 'Религиозный памятник',
      latitude: 55.7353,
      longitude: 37.5535,
      what_to_visit: 'Монастырские здания, кладбище, музей',
      why_interesting: 'Элегантные белые стены, монастырь XVI века'
    }
  ];

  if (!fs.existsSync(dataFilePath)) {
    fs.writeFileSync(dataFilePath, JSON.stringify(defaultPlaces, null, 2));
    console.log(`Created places database at ${dataFilePath}`);
  }
}

function getPlaces() {
  try {
    const data = fs.readFileSync(dataFilePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading places:', error);
    return [];
  }
}

// Helper function to calculate distance using Haversine formula
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.asin(Math.sqrt(Math.min(1, a)));
  return R * c;
}

const CATEGORY_GROUP_LABELS = Object.fromEntries(
  PLACE_CATEGORIES.map(({ id, label }) => [id, label])
);

const ALL_CATEGORY_IDS = PLACE_CATEGORIES.map(({ id }) => id);

function normalizeCategories(categories) {
  if (categories === undefined) return ALL_CATEGORY_IDS;
  const values = Array.isArray(categories) ? categories : [categories];
  return [...new Set(values.filter((category) => ALL_CATEGORY_IDS.includes(category)))];
}

app.get('/api/place-categories', (req, res) => {
  res.json({ categories: PLACE_CATEGORIES });
});

// Routes
app.get('/api/places', async (req, res) => {
  try {
    const { lat, lng, radius_km, categories } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({
        error: 'Missing latitude and longitude parameters'
      });
    }

    const latitude = Number(lat);
    const longitude = Number(lng);
    const radius = Number(radius_km ?? 10);
    if (
      !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      !Number.isFinite(longitude) || longitude < -180 || longitude > 180 ||
      !Number.isFinite(radius) || radius <= 0 || radius > 50
    ) {
      return res.status(400).json({ error: 'Invalid coordinates or radius (maximum 50 km)' });
    }

    const requestedCategories = categories === undefined
      ? ALL_CATEGORY_IDS
      : (Array.isArray(categories) ? categories : [categories]);
    const selectedCategories = normalizeCategories(requestedCategories);
    if (requestedCategories.length !== selectedCategories.length || selectedCategories.length === 0) {
      return res.status(400).json({ error: 'Select at least one valid place category' });
    }
    const allPlaces = getPlaces();

    // Existing curated Moscow entries remain available alongside live OSM results.
    const curatedPlaces = allPlaces
      .map((place) => ({
        ...place,
        id: String(place.id),
        category_group: place.category_group || 'landmarks',
        category_label: place.category_label || CATEGORY_GROUP_LABELS[place.category_group || 'landmarks'],
        distance_km: calculateDistance(latitude, longitude, place.latitude, place.longitude)
      }))
      .filter((place) => place.distance_km <= radius)
      .filter((place) => !selectedCategories || selectedCategories.includes(place.category_group));

    let osmPlaces = [];
    let warning;
    try {
      osmPlaces = await searchAttractions({
        lat: latitude,
        lng: longitude,
        radiusKm: radius,
        categories: selectedCategories,
      });
    } catch (error) {
      console.error('OpenStreetMap search failed:', error.message);
      warning = 'Не удалось загрузить новые места из OpenStreetMap. Показаны встроенные карточки и каталог GeoNames.';
    }

    const worldPlaces = [];
    for (const place of nearbyWorldPlaces(latitude, longitude, radius, calculateDistance)) {
      if (!selectedCategories.includes(place.category_group)) continue;
      worldPlaces.push({
        ...place,
        category_label: CATEGORY_GROUP_LABELS[place.category_group],
        distance_km: calculateDistance(latitude, longitude, place.latitude, place.longitude),
      });
    }
    const byName = new Map();
    const placesWithDistance = [];
    for (const place of [...curatedPlaces, ...osmPlaces, ...worldPlaces]) {
      const name = place.name.toLocaleLowerCase('ru').replace(/ё/g, 'е')
        .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
      const matches = byName.get(name) ?? [];
      if (matches.some((existing) =>
        calculateDistance(existing.latitude, existing.longitude, place.latitude, place.longitude) < 0.25
      )) continue;
      matches.push(place);
      byName.set(name, matches);
      placesWithDistance.push(place);
    }
    placesWithDistance.sort((a, b) => a.distance_km - b.distance_km);

    res.json({
      places: placesWithDistance,
      total: placesWithDistance.length,
      source: 'OpenStreetMap',
      attribution: 'Данные © участники OpenStreetMap и GeoNames (CC BY 4.0)',
      ...(warning ? { warning } : {})
    });
  } catch (error) {
    console.error('Error in /api/places:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/places/:id', (req, res) => {
  try {
    const { id } = req.params;
    const placeId = parseInt(id);

    const places = getPlaces();
    const place = getWorldPlace(id) ?? places.find((p) => p.id === placeId);

    if (!place) {
      return res.status(404).json({ error: 'Place not found' });
    }

    res.json(place);
  } catch (error) {
    console.error('Error in /api/places/:id:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Раздача собранного фронтенда (production)
const distPath = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));

  // SPA fallback: любой не-API маршрут отдаёт index.html
  app.get(/^\/(?!api\/|health$).*/, (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// Error handling
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

// Initialize and start
initializeData();

const onListen = () => {
  console.log(`Server running on http://127.0.0.1:${PORT}`);
  console.log(`Database: ${dataFilePath}`);
};

if (process.env.MAPSGUIDE_LISTEN_HOST) {
  app.listen(PORT, process.env.MAPSGUIDE_LISTEN_HOST, onListen);
} else {
  app.listen(PORT, onListen);
}

