import React, { useEffect, useRef, useState } from 'react';
import { SearchForm } from './components/SearchForm';
import { Map } from './components/Map';
import { PlacesList } from './components/PlacesList';
import { PlaceDetail } from './components/PlaceDetail';
import { MuseumChallenges } from './components/MuseumChallenges';
import { WalkRecommendations } from './components/WalkRecommendations';
import { placesAPI } from './api';
import { PlaceWithDistance } from './types';
import { useUserLocation, type UserCoords } from './hooks/useUserLocation';
import './App.css';

function App() {
  const latestSearch = useRef(0);
  const manuallySelected = useRef(false);
  const [radius, setRadius] = useState(5);
  const [places, setPlaces] = useState<PlaceWithDistance[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [warning, setWarning] = useState<string | undefined>();
  const [selectedPlace, setSelectedPlace] = useState<PlaceWithDistance | null>(null);
  const [section, setSection] = useState<'search' | 'walk' | 'museums'>('search');
  const routePanel = useRef<HTMLDetailsElement>(null);
  const geo = useUserLocation();
  const [start, setStart] = useState<UserCoords | null>(null);
  const [end, setEnd] = useState<UserCoords | null>(null);
  const [pick, setPick] = useState<'start' | 'end' | null>(null);
  const [line, setLine] = useState<[number, number][]>([]);
  const [message, setMessage] = useState('');
  const active = useRef<AbortController | null>(null);

  function requestLocation() {
    setPick(null);
    manuallySelected.current = false;
    geo.request();
  }

  function clearRoute() {
    active.current?.abort();
    active.current = null;
    setLine([]);
    setMessage('');
  }
  useEffect(() => {
    if (geo.coords) {
      clearRoute();
      setStart(geo.coords);
      if (!manuallySelected.current) handleSearch(geo.coords.lat, geo.coords.lng, radius);
    }
  }, [geo.coords]);
  useEffect(() => () => active.current?.abort(), []);

  async function route() {
    if (!start || !end) return;
    clearRoute();
    const controller = new AbortController();
    active.current = controller;
    const timer = window.setTimeout(() => controller.abort(), 15000);
    setMessage('Строим маршрут…');
    try {
      const url = 'https://router.project-osrm.org/route/v1/driving/' +
        [start, end].map(p => p.lng + ',' + p.lat).join(';') +
        '?overview=full&geometries=geojson';
      const response = await fetch(url, { signal: controller.signal, cache: 'no-store', referrerPolicy: 'no-referrer' });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (active.current !== controller) return;
      if (data.code === 'NoRoute' || data.code === 'NoSegment') {
        setMessage('Маршрут по дорогам не найден. Выберите другие точки.');
        return;
      }
      const points = data.routes?.[0]?.geometry?.coordinates;
      if (data.code !== 'Ok' || !Array.isArray(points) || points.length < 2 ||
          !points.every(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))) throw new Error();
      setLine(points.map(([lng, lat]: number[]) => [lat, lng]));
      setMessage('Автомобильный маршрут построен.');
    } catch {
      if (active.current === controller) setMessage('Не удалось получить маршрут. Повторите попытку.');
    } finally {
      window.clearTimeout(timer);
      if (active.current === controller) active.current = null;
    }
  }

  const [searchParams, setSearchParams] = useState({
    lat: 55.7539,
    lng: 37.6208,
    radius: 5,
  });

  const handleSearch = async (lat: number, lng: number, radius: number) => {
    const searchId = ++latestSearch.current;
    setLoading(true);
    setError(undefined);
    setWarning(undefined);
    setPlaces([]);
    setSelectedPlace(null);

    try {
      setSearchParams({ lat, lng, radius });
      const response = await placesAPI.search({ lat, lng, radius_km: radius });
      if (searchId !== latestSearch.current) return;
      setPlaces(response.places);
      setWarning(response.warning);
    } catch (err: any) {
      if (searchId !== latestSearch.current) return;
      setError(err.response?.data?.error || 'Не удалось загрузить места');
    } finally {
      if (searchId === latestSearch.current) setLoading(false);
    }
  };

  const handleCenterChange = (lat: number, lng: number, nextRadius = radius) => {
    manuallySelected.current = true;
    handleSearch(lat, lng, nextRadius);
  };

  useEffect(() => {
    if (latestSearch.current === 0) handleSearch(searchParams.lat, searchParams.lng, radius);
  }, []);

  return (
    <div className="app">
      <div className="container">
        <main className="main" aria-label="Карта мест">
          <Map
            centerLat={searchParams.lat}
            centerLng={searchParams.lng}
            radius={radius}
            places={places}
            onMarkerClick={setSelectedPlace}
            onCenterChange={handleCenterChange}
            userCoords={geo.coords}
            start={start}
            destination={end}
            route={line}
            onPick={pick ? (lat, lng) => {
              clearRoute();
              if (pick === 'start') setStart({ lat, lng });
              else setEnd({ lat, lng });
              setPick(null);
            } : undefined}
          />
        </main>

        <section className="search-panel" aria-label="Поиск мест">
          <nav className="walk-switch" aria-label="Разделы поиска">
            <button type="button" className="btn-secondary" aria-pressed={section === 'search'} onClick={() => setSection('search')}>Поиск</button>
            <button type="button" className="btn-secondary" aria-pressed={section === 'walk'} onClick={() => setSection('walk')}>Прогулка под тебя</button>
            <button type="button" className="btn-secondary" aria-pressed={section === 'museums'} onClick={() => setSection('museums')}>Музейные челленджи</button>
          </nav>
          <div hidden={section !== 'search'}>
            <SearchForm
              onSearch={handleCenterChange}
              radius={radius}
              onRadiusChange={setRadius}
              loading={loading}
              initialLat={searchParams.lat}
              initialLng={searchParams.lng}
              geoLoading={geo.loading}
              onRequestGeolocation={requestLocation}
            />
          </div>
          <details className="route-panel" ref={routePanel}>
            <summary>Автомобильный маршрут</summary>
            <div className="search-form">
              <p>Старт: {start ? start.lat.toFixed(4) + ', ' + start.lng.toFixed(4) : 'не выбран'}</p>
              <button className="btn-secondary" disabled={geo.loading} onClick={requestLocation}>
                {geo.loading ? 'Определяем…' : 'Определить местоположение'}
              </button>
              <button className="btn-secondary" aria-pressed={pick === 'start'} onClick={() => { geo.cancel(); setPick('start'); }}>Выбрать старт на карте</button>
              <p>Назначение: {end ? end.lat.toFixed(4) + ', ' + end.lng.toFixed(4) : 'не выбрано'}</p>
              <button className="btn-secondary" aria-pressed={pick === 'end'} onClick={() => setPick('end')}>Выбрать назначение на карте</button>
              {pick && <p role="status">Нажмите на карту, чтобы задать {pick === 'start' ? 'старт' : 'назначение'}.</p>}
              <small>При построении координаты обеих точек передаются в OSRM.</small>
              <button className="btn-primary" disabled={!start || !end || !!pick} onClick={route}>Построить маршрут</button>
              <p role="status">{message}</p>
            </div>
          </details>
          {geo.error && <p className="location-error" role="status">{geo.error}</p>}
        </section>
        <section className="results-panel" aria-label={section === 'search' ? 'Результаты поиска' : undefined}>
          {section === 'search' && <PlacesList
            places={places}
            loading={loading}
            error={error}
            warning={warning}
            onSelectPlace={setSelectedPlace}
          />}
          <WalkRecommendations hidden={section !== 'walk'} places={places} loading={loading} error={error} warning={warning} onSelectPlace={setSelectedPlace} />
          {section === 'museums' && <MuseumChallenges />}
          {section !== 'museums' && <p className="credits">Данные о местах: <a href="https://www.geonames.org/">GeoNames</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>).</p>}
        </section>
      </div>

      <PlaceDetail onDestination={place => {
        clearRoute();
        if (routePanel.current) {
          routePanel.current.open = true;
          routePanel.current.querySelector('summary')?.focus();
        }
        setEnd({ lat: place.latitude, lng: place.longitude });
        setPick(null);
        setSelectedPlace(null);
      }} place={selectedPlace} onClose={() => setSelectedPlace(null)} />

    </div>
  );
}

export default App;
