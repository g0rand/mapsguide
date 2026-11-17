import React, { useState } from 'react';
import { SearchForm } from './components/SearchForm';
import { Map } from './components/Map';
import { PlacesList } from './components/PlacesList';
import { PlaceDetail } from './components/PlaceDetail';
import { placesAPI } from './api';
import { PlaceWithDistance } from './types';
import './App.css';

function App() {
  const [places, setPlaces] = useState<PlaceWithDistance[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [selectedPlace, setSelectedPlace] = useState<PlaceWithDistance | null>(null);

  const [searchParams, setSearchParams] = useState({
    lat: 55.7539,
    lng: 37.6208,
    radius: 5,
  });

  const handleSearch = async (lat: number, lng: number, radius: number) => {
    setLoading(true);
    setError(undefined);
    setPlaces([]);

    try {
      setSearchParams({ lat, lng, radius });
      const response = await placesAPI.search({ lat, lng, radius_km: radius });
      setPlaces(response.places);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to fetch places');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <header className="header">
        <h1>🗺️ MapsGuide</h1>
        <p>Discover landmarks and attractions around you</p>
      </header>

      <div className="container">
        <aside className="sidebar">
          <SearchForm onSearch={handleSearch} loading={loading} />
          <PlacesList
            places={places}
            loading={loading}
            error={error}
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
          />
        </main>
      </div>

      <PlaceDetail place={selectedPlace} onClose={() => setSelectedPlace(null)} />
    </div>
  );
}

export default App;
