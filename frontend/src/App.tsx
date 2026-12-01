import React, { useEffect, useRef, useState } from 'react';
import { SearchForm } from './components/SearchForm';
import { Map } from './components/Map';
import { PlacesList } from './components/PlacesList';
import { PlaceDetail } from './components/PlaceDetail';
import { placesAPI } from './api';
import { PlaceWithDistance } from './types';
import { useUserLocation } from './hooks/useUserLocation';
import './App.css';

function App() {
  const [places, setPlaces] = useState<PlaceWithDistance[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [warning, setWarning] = useState<string | undefined>();
  const [selectedPlace, setSelectedPlace] = useState<PlaceWithDistance | null>(null);
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  const { status: geoStatus, coords: userCoords, error: geoError } = useUserLocation();

  const [searchParams, setSearchParams] = useState({
    lat: 55.7539,
    lng: 37.6208,
    radius: 5,
  });

  const handleSearch = async (lat: number, lng: number, radius: number) => {
    setLoading(true);
    setError(undefined);
    setWarning(undefined);
    setPlaces([]);

    try {
      setSearchParams({ lat, lng, radius });
      const response = await placesAPI.search({ lat, lng, radius_km: radius });
      setPlaces(response.places);
      setWarning(response.warning);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to fetch places');
    } finally {
      setLoading(false);
    }
  };

  const handleCenterChange = (lat: number, lng: number) => {
    handleSearch(lat, lng, searchParams.radius);
  };

  // Когда геопозиция определена — переносим центр поиска на пользователя
  const appliedUserCoords = useRef(false);
  useEffect(() => {
    if (!userCoords || appliedUserCoords.current) return;
    appliedUserCoords.current = true;
    handleSearch(userCoords.lat, userCoords.lng, searchParams.radius);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userCoords]);

  return (
    <div className="app">
      <div className="container">
        <aside className="sidebar">
          <SearchForm
            onSearch={handleSearch}
            loading={loading}
            initialLat={searchParams.lat}
            initialLng={searchParams.lng}
            geoLoading={geoStatus === 'loading'}
          />
          <PlacesList
            places={places}
            loading={loading}
            error={error}
            warning={warning}
            onSelectPlace={setSelectedPlace}
          />
        </aside>

        <main className="main">
          <Map
            centerLat={searchParams.lat}
            centerLng={searchParams.lng}
            radius={searchParams.radius}
            places={places}
            onMarkerClick={setSelectedPlace}
            onCenterChange={handleCenterChange}
            userCoords={userCoords}
          />
        </main>
      </div>

      <PlaceDetail place={selectedPlace} onClose={() => setSelectedPlace(null)} />

      {!noticeDismissed && (geoStatus === 'denied' || geoStatus === 'error') && geoError && (
        <div className="geo-notice" role="status">
          <span className="geo-notice__text">{geoError}</span>
          <button
            type="button"
            className="geo-notice__close"
            aria-label="Закрыть уведомление"
            onClick={() => setNoticeDismissed(true)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
