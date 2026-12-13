import React, { useEffect, useRef, useState } from 'react';
import { SearchForm } from './components/SearchForm';
import { Map } from './components/Map';
import { PlacesList } from './components/PlacesList';
import { PlaceDetail } from './components/PlaceDetail';
import { MuseumChallenges } from './components/MuseumChallenges';
import { WalkRecommendations } from './components/WalkRecommendations';
import { PersonalizedPlaylist } from './components/PersonalizedPlaylist';
import { SourceResearchPanel } from './components/SourceResearchPanel';
import { placesAPI } from './api';
import { PlaceWithDistance } from './types';
import { useUserLocation, type UserCoords } from './hooks/useUserLocation';
import { MapTools, type MapPanel } from './components/MapTools';
import { recordPlaylistInteraction } from './playlist';
import './App.css';
import './MapTools.css';

const routeNumber = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });

function App() {
  const latestSearch = useRef(0);
  const [radius, setRadius] = useState(5);
  const [places, setPlaces] = useState<PlaceWithDistance[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [warning, setWarning] = useState<string | undefined>();
  const [selectedPlace, setSelectedPlace] = useState<PlaceWithDistance | null>(null);
  const [activePanel, setActivePanel] = useState<MapPanel | null>(null);
  const routeHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!activePanel) return;
    function closePanel(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog[open]')) return;
      setActivePanel(null);
      setPick(current => current === 'walk' ? null : current);
      document.getElementById('map-tool-' + activePanel)?.focus();
    }
    window.addEventListener('keydown', closePanel);
    return () => window.removeEventListener('keydown', closePanel);
  }, [activePanel]);
  const geo = useUserLocation();
  const walkLocation = useRef(false);
  const [start, setStart] = useState<UserCoords | null>(null);
  const [end, setEnd] = useState<UserCoords | null>(null);
  const [destinationName, setDestinationName] = useState('');
  const [pendingDestination, setPendingDestination] = useState<UserCoords | null>(null);
  const [pick, setPick] = useState<'start' | 'end' | 'walk' | null>(null);
  const [line, setLine] = useState<[number, number][]>([]);
  const [walkLine, setWalkLine] = useState<[number, number][]>([]);
  const [mapRouteMode, setMapRouteMode] = useState<'route' | 'walk'>('route');
  const [message, setMessage] = useState('');
  const active = useRef<AbortController | null>(null);

  function selectPlace(place: PlaceWithDistance) {
    recordPlaylistInteraction(place, 'selected');
    setSelectedPlace(place);
  }

  function ratePlace(place: PlaceWithDistance, kind: 'liked' | 'disliked') {
    recordPlaylistInteraction(place, kind);
  }

  function requestLocation(forWalk = false) {
    setPick(null);
    walkLocation.current = forWalk;
    if (forWalk) setPendingDestination(null);
    geo.request();
  }

  function pickStart() {
    setActivePanel('route');
    setMapRouteMode('route');
    chooseRoutePoint('start');
  }

  function pickWalkStart() {
    geo.cancel();
    setPendingDestination(null);
    setPick(current => current === 'walk' ? null : 'walk');
  }

  function clearRoute() {
    active.current?.abort();
    active.current = null;
    setLine([]);
    setMessage('');
  }
  useEffect(() => {
    if (geo.coords && !pendingDestination) {
      if (!walkLocation.current) {
        clearRoute();
        setStart(geo.coords);
      }
      handleSearch(geo.coords.lat, geo.coords.lng, radius);
    }
  }, [geo.coords]);
  useEffect(() => {
    if (!pendingDestination) return;
    if (geo.coords) {
      setPendingDestination(null);
      setStart(geo.coords);
      void route(geo.coords, pendingDestination);
    } else if (geo.error) {
      setPendingDestination(null);
    }
  }, [geo.coords, geo.error, pendingDestination]);
  useEffect(() => () => active.current?.abort(), []);

  async function route(start: UserCoords | null, end: UserCoords | null) {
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
      const result = data.routes?.[0];
      const points = result?.geometry?.coordinates;
      if (data.code !== 'Ok' || !Array.isArray(points) || points.length < 2 ||
          !Number.isFinite(result.distance) || result.distance < 0 ||
          !Number.isFinite(result.duration) || result.duration < 0 ||
          !points.every(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))) throw new Error();
      setLine(points.map(([lng, lat]: number[]) => [lat, lng]));
      const minutes = Math.round(result.duration / 60);
      const duration = minutes < 1 ? 'менее 1 мин' : minutes < 60 ? `${minutes} мин` :
        `${Math.floor(minutes / 60)} ч ${minutes % 60} мин`;
      setMessage(`${routeNumber.format(result.distance / 1000)} км · ${duration}`);
    } catch {
      if (active.current === controller) setMessage('Не удалось получить маршрут. Повторите попытку.');
    } finally {
      window.clearTimeout(timer);
      if (active.current === controller) active.current = null;
    }
  }

  function chooseRoutePoint(point: 'start' | 'end') {
    geo.cancel();
    setPendingDestination(null);
    setPick(point);
  }

  function selectDestination(place: PlaceWithDistance, fromUser: boolean) {
    const destination = { lat: place.latitude, lng: place.longitude };
    clearRoute();
    setMapRouteMode('route');
    setActivePanel('route');
    setEnd(destination);
    setDestinationName(place.name);
    setPick(null);
    setSelectedPlace(null);
    if (!fromUser) {
      if (pendingDestination) geo.cancel();
      setPendingDestination(null);
      return;
    }
    setStart(geo.coords);
    if (geo.coords) {
      void route(geo.coords, destination);
    } else {
      walkLocation.current = false;
      setPendingDestination(destination);
      if (!geo.loading) geo.request();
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
    if (geo.loading) {
      geo.cancel();
      setPendingDestination(null);
    }
    handleSearch(lat, lng, nextRadius);
  };

  useEffect(() => {
    if (latestSearch.current === 0) handleSearch(searchParams.lat, searchParams.lng, radius);
  }, []);

  useEffect(() => {
    if (activePanel === 'route') routeHeading.current?.focus();
  }, [activePanel]);
  const showWalkOnMap = activePanel === 'walk' || (mapRouteMode === 'walk' && walkLine.length > 0);

  return (
    <div className="app">
      <div className={`container map-workspace${activePanel === 'route' ? ' map-workspace--route' : ''}`}>
        <MapTools activePanel={activePanel} onToggle={panel => {
          setPick(current => current === 'walk' || panel === 'walk' ? null : current);
          if (panel === 'route' || panel === 'walk') setMapRouteMode(panel);
          setActivePanel(current => current === panel ? null : panel);
        }} geoLoading={geo.loading} onLocate={() => requestLocation(activePanel === 'walk')} />
        <main className="main" aria-label="Карта мест">
          <Map
            centerLat={searchParams.lat}
            centerLng={searchParams.lng}
            radius={radius}
            places={places}
            onMarkerClick={selectPlace}
            onCenterChange={handleCenterChange}
            userCoords={geo.coords}
            start={showWalkOnMap ? searchParams : start}
            destination={showWalkOnMap ? null : end}
            route={showWalkOnMap ? walkLine : line}
            onPick={pick ? (lat, lng) => {
              setPick(null);
              if (pick === 'walk') {
                handleCenterChange(lat, lng);
              } else {
                clearRoute();
                if (pick === 'start') setStart({ lat, lng });
                else {
                  setEnd({ lat, lng });
                  setDestinationName('');
                }
              }
            } : undefined}
          />
        </main>

        <div className="map-panels">
          <SearchForm
            onSearch={(lat, lng, nextRadius) => {
              handleCenterChange(lat, lng, nextRadius);
              if (activePanel === 'search') setActivePanel('results');
            }}
            radius={radius}
            onRadiusChange={setRadius}
            loading={loading}
            initialLat={searchParams.lat}
            initialLng={searchParams.lng}
            geoLoading={geo.loading}
            onRequestGeolocation={() => requestLocation()}
            activePanel={activePanel}
          />
          <section className="search-panel route-panel" id="map-panel-route" aria-labelledby="map-tool-route" hidden={activePanel !== 'route'}>
            <header>
              <h2 ref={routeHeading} tabIndex={-1}>Автомобильный маршрут</h2>
              <p className="route-status" role="status">{message}</p>
            </header>
            <div className="search-form">
              <p>Старт: {start ? start.lat.toFixed(4) + ', ' + start.lng.toFixed(4) : 'не выбран'}</p>
              <button className="btn-secondary" disabled={geo.loading} onClick={() => requestLocation()}>
                {geo.loading ? 'Определяем…' : 'Определить местоположение'}
              </button>
              {geo.error && <p className="location-error" role="status">{geo.error}</p>}
              <button className="btn-secondary" aria-pressed={pick === 'start'} onClick={() => chooseRoutePoint('start')}>Выбрать старт на карте</button>
              <p>Назначение: {destinationName || (end ? end.lat.toFixed(4) + ', ' + end.lng.toFixed(4) : 'не выбрано')}</p>
              <button className="btn-secondary" aria-pressed={pick === 'end'} onClick={() => chooseRoutePoint('end')}>Выбрать назначение на карте</button>
              {(pick === 'start' || pick === 'end') && <p role="status">Нажмите на карту, чтобы задать {pick === 'start' ? 'старт' : 'назначение'}.</p>}
              <small>При построении координаты обеих точек передаются в OSRM.</small>
              <button className="btn-primary" disabled={!start || !end || !!pick || geo.loading} onClick={() => route(start, end)}>Построить маршрут</button>
            </div>
          </section>
          <section className="results-panel" id="map-panel-results" aria-labelledby="map-tool-results" hidden={activePanel !== 'results'}>
            <PlacesList places={places} loading={loading} error={error} warning={warning} onSelectPlace={selectPlace} />
          </section>
          <section className="results-panel" id="map-panel-walk" aria-labelledby="map-tool-walk" hidden={activePanel !== 'walk'}>
            <WalkRecommendations hidden={activePanel !== 'walk'} places={places} loading={loading} error={error} warning={warning} onSelectPlace={selectPlace}
              start={searchParams} radius={radius} pickingStart={pick === 'walk'} geoLoading={geo.loading}
              onPickStart={pickWalkStart}
              onLocate={() => requestLocation(true)} onRoute={setWalkLine} />
            <PersonalizedPlaylist hidden={activePanel !== 'walk'} places={places} radius={radius} loading={loading} error={error} warning={warning} onSelectPlace={selectPlace} />
          </section>
          <section className="results-panel" id="map-panel-museums" aria-labelledby="map-tool-museums" hidden={activePanel !== 'museums'}>
            <MuseumChallenges />
          </section>
          <section className="results-panel" id="map-panel-credits" aria-labelledby="map-tool-credits" hidden={activePanel !== 'credits'}>
            <p className="credits">Данные о местах: <a href="https://www.geonames.org/">GeoNames</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>).</p>
            <SourceResearchPanel />
          </section>
        </div>
        {activePanel !== 'route' && (geo.loading || geo.error) && <div className="location-error map-status">
          <p role="status">{geo.loading ? 'Определяем местоположение…' : geo.error}</p>
          <button type="button" className="btn-secondary" onClick={activePanel === 'walk' ? pickWalkStart : pickStart}>Выбрать старт на карте</button>
        </div>}
      </div>

      <PlaceDetail onDestination={selectDestination} onRate={ratePlace} place={selectedPlace} onClose={() => setSelectedPlace(null)} />

    </div>
  );
}

export default App;
