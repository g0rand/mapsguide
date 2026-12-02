import assert from 'node:assert/strict';
import test from 'node:test';
import { searchAttractions } from './places.js';

test('searchAttractions maps named OSM nodes and ways with categories and distance', async () => {
  let requestBody = '';
  const fetchImpl = async (_url, options) => {
    requestBody = options.body;
    return {
      ok: true,
      json: async () => ({
        elements: [
          {
            type: 'node',
            id: 101,
            lat: 55.75,
            lon: 37.62,
            tags: { name: 'Музей', tourism: 'museum', description: 'Описание музея', website: 'https://museum.example' },
          },
          {
            type: 'way',
            id: 202,
            center: { lat: 55.751, lon: 37.621 },
            tags: { name: 'Смотровая площадка', tourism: 'viewpoint' },
          },
        ],
      }),
    };
  };

  const places = await searchAttractions({
    lat: 55.75,
    lng: 37.62,
    radiusKm: 2,
    fetchImpl,
  });

  assert.equal(places.length, 2);
  assert.equal(places[0].id, 'node/101');
  assert.equal(places[0].name, 'Музей');
  assert.equal(places[0].category, 'Музей');
  assert.equal(places[0].description, 'Описание музея');
  assert.equal(places[0].website, 'https://museum.example');
  assert.equal(places[0].distance_km, 0);
  assert.equal(places[1].id, 'way/202');
  assert.equal(places[1].category, 'Смотровая площадка');
  assert.match(decodeURIComponent(requestBody), /around:2000,55\.75,37\.62/);
});

test('searchAttractions ignores unnamed, unlocated, and out-of-radius elements', async () => {
  const fetchImpl = async () => ({
    ok: true,
    json: async () => ({
      elements: [
        { type: 'node', id: 1, lat: 55.75, lon: 37.62, tags: { tourism: 'attraction' } },
        { type: 'way', id: 2, tags: { name: 'Нет координат', tourism: 'museum' } },
        { type: 'node', id: 3, lat: 56, lon: 38, tags: { name: 'Далеко', tourism: 'museum' } },
      ],
    }),
  });

  const places = await searchAttractions({
    lat: 55.75,
    lng: 37.62,
    radiusKm: 1,
    fetchImpl,
  });

  assert.deepEqual(places, []);
});

test('searchAttractions falls back to another endpoint and removes duplicate OSM elements', async () => {
  const requests = [];
  const fetchImpl = async (url) => {
    requests.push(url);
    if (requests.length === 1) return { ok: false, status: 429 };
    return {
      ok: true,
      json: async () => ({
        elements: [
          { type: 'node', id: 5, lat: 55.75, lon: 37.62, tags: { name: 'Парк', leisure: 'park' } },
          { type: 'node', id: 5, lat: 55.75, lon: 37.62, tags: { name: 'Парк', leisure: 'park' } },
        ],
      }),
    };
  };

  const places = await searchAttractions({
    lat: 55.75,
    lng: 37.62,
    radiusKm: 1,
    fetchImpl,
  });

  assert.equal(requests.length, 2);
  assert.equal(places.length, 1);
});

test('searchAttractions sends a descriptive user agent', async () => {
  let userAgent;
  const fetchImpl = async (_url, options) => {
    userAgent = options.headers['User-Agent'];
    return { ok: true, json: async () => ({ elements: [] }) };
  };

  await searchAttractions({ lat: 55.75, lng: 37.62, radiusKm: 1, fetchImpl });
  assert.match(userAgent, /MapsGuide/);
});

test('searchAttractions includes visitable cultural, religious, natural, and heritage places', async () => {
  let query = '';
  const elements = [
    { type: 'node', id: 1, lat: 55.75, lon: 37.62, tags: {
      name: 'Дом культуры', amenity: 'arts_centre', description: 'Концерты и кружки',
      'addr:street': 'Улица Мира', 'addr:housenumber': '10', website: 'https://example.org',
      opening_hours: 'Mo-Fr 10:00-20:00', phone: '+70000000000', wikipedia: 'ru:Дом культуры',
    } },
    { type: 'node', id: 2, lat: 55.75, lon: 37.62, tags: { name: 'Театр', amenity: 'theatre' } },
    { type: 'node', id: 3, lat: 55.75, lon: 37.62, tags: { name: 'Храм', amenity: 'place_of_worship', religion: 'christian' } },
    { type: 'node', id: 4, lat: 55.75, lon: 37.62, tags: { name: 'Парк', leisure: 'park' } },
    { type: 'node', id: 5, lat: 55.75, lon: 37.62, tags: { name: 'Гора', natural: 'peak' } },
    { type: 'way', id: 6, center: { lat: 55.751, lon: 37.621 }, tags: { name: 'Старинный дом', historic: 'house' } },
  ];

  const places = await searchAttractions({
    lat: 55.75,
    lng: 37.62,
    radiusKm: 2,
    fetchImpl: async (_url, options) => {
      query = decodeURIComponent(options.body);
      return { ok: true, json: async () => ({ elements }) };
    },
  });

  assert.match(query, /\["amenity"~/);
  assert.match(query, /\["historic"~/);
  assert.match(query, /\["natural"~/);
  assert.equal(places.length, 6);
  assert.deepEqual(
    Object.fromEntries(places.map((place) => [place.name, place.category_group])),
    {
      'Дом культуры': 'culture',
      'Театр': 'culture',
      'Храм': 'religious',
      'Парк': 'nature',
      'Гора': 'nature',
      'Старинный дом': 'landmarks',
    }
  );
  assert.equal(places[0].address, 'Улица Мира, 10');
  assert.equal(places[0].website, 'https://example.org');
  assert.equal(places[0].opening_hours, 'Mo-Fr 10:00-20:00');
  assert.equal(places[0].phone, '+70000000000');
  assert.equal(places[0].wikipedia, 'ru:Дом культуры');
});

test('searchAttractions only queries the selected groups', async () => {
  let query = '';
  await searchAttractions({
    lat: 55.75,
    lng: 37.62,
    radiusKm: 1,
    categories: ['culture'],
    fetchImpl: async (_url, options) => {
      query = decodeURIComponent(options.body);
      return { ok: true, json: async () => ({ elements: [] }) };
    },
  });

  assert.match(query, /arts_centre/);
  assert.doesNotMatch(query, /"historic"/);
});

test('searchAttractions returns no results without querying when no categories are selected', async () => {
  let requested = false;
  const places = await searchAttractions({
    lat: 55.75,
    lng: 37.62,
    radiusKm: 1,
    categories: [],
    fetchImpl: async () => {
      requested = true;
      throw new Error('should not request');
    },
  });

  assert.deepEqual(places, []);
  assert.equal(requested, false);
});

test('searchAttractions preserves originals and uses Russian OSM tags and country-scoped fallbacks', async () => {
  const elements = [
    { type: 'node', id: 1, lat: 55.75, lon: 37.62, tags: {
      name: 'Museum', 'name:ru': 'Музей', description: 'Art museum',
      'description:ru': 'Художественный музей', tourism: 'museum',
    } },
    { type: 'node', id: 2, lat: 55.75, lon: 37.62, tags: {
      name: 'Staryy Park', description: 'City park', leisure: 'park',
    } },
    { type: 'node', id: 3, lat: 55.75, lon: 37.62, tags: {
      name: 'City Hall', historic: 'house',
    } },
    { type: 'node', id: 1 },
    { type: 'node', id: 2 },
  ];
  const [museum, park, cityHall] = await searchAttractions({
    lat: 55.75, lng: 37.62, radiusKm: 1,
    fetchImpl: async () => ({ ok: true, json: async () => ({ elements }) }),
  });
  assert.equal(museum.name, 'Музей');
  assert.equal(museum.description, 'Художественный музей');
  assert.equal(museum.localization.original_name, 'Museum');
  assert.equal(museum.localization.original_description, 'Art museum');
  assert.equal(museum.localization.name_source, 'OpenStreetMap name:ru');
  assert.equal(park.name, 'Старый Парк');
  assert.equal(park.localization.name_method, 'transliteration');
  assert.equal(park.description, 'Парк · Россия');
  assert.equal(park.localization.description_method, 'category_location');
  assert.equal(cityHall.name, 'City Hall');
});
