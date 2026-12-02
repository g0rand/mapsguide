import React, { useEffect, useState } from 'react';
import type { MapPanel } from './MapTools';

interface SearchFormProps {
  onSearch: (lat: number, lng: number, radius: number) => void;
  loading: boolean;
  radius: number;
  onRadiusChange: (radius: number) => void;
  initialLat?: number;
  initialLng?: number;
  geoLoading: boolean;
  onRequestGeolocation: () => void;
  activePanel: MapPanel | null;
}

export const SearchForm: React.FC<SearchFormProps> = ({
  onSearch,
  loading,
  radius,
  onRadiusChange,
  initialLat = 55.7539,
  initialLng = 37.6208,
  geoLoading,
  onRequestGeolocation,
  activePanel,
}) => {
  // Moscow center as default
  const [lat, setLat] = useState(initialLat);
  const [lng, setLng] = useState(initialLng);

  // Синхронизируем поля, когда координаты меняются извне (например, из геолокации)
  useEffect(() => {
    setLat(initialLat);
    setLng(initialLng);
  }, [initialLat, initialLng]);

  const handleSearch = () => {
    if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      onSearch(lat, lng, radius);
    }
  };

  const handleRadiusChange = (newRadius: number) => {
    onRadiusChange(newRadius);
  };

  const handleRadiusEnd = () => {
    handleSearch();
  };

  return (
    <>
      <section
        className="search-panel"
        id="map-panel-search"
        aria-labelledby="map-tool-search"
        hidden={activePanel !== 'search'}
      >
        <div className="search-form">
          <h1>Поиск мест</h1>
          <div className="form-group">
            <div className="coords-input">
              <label>
                Широта
                <input
                  type="number"
                  step="0.0001"
                  value={Number.isNaN(lat) ? '' : lat}
                  onChange={(e) => setLat(parseFloat(e.target.value))}
                />
              </label>
              <label>
                Долгота
                <input
                  type="number"
                  step="0.0001"
                  value={Number.isNaN(lng) ? '' : lng}
                  onChange={(e) => setLng(parseFloat(e.target.value))}
                />
              </label>
            </div>
            <div className="location-actions">
              <button
                type="button"
                onClick={onRequestGeolocation}
                disabled={geoLoading}
                className="btn-secondary"
              >
                {geoLoading ? 'Определяем…' : 'Моё местоположение'}
              </button>
            </div>
          </div>
          <button onClick={handleSearch} disabled={loading} className="btn-primary">
            {loading ? 'Ищем места…' : 'Найти места'}
          </button>
        </div>
      </section>
      <section
        className="search-panel"
        id="map-panel-filters"
        aria-labelledby="map-tool-filters"
        hidden={activePanel !== 'filters'}
      >
        <div className="search-form">
          <div className="form-group">
            <label className="radius-label" htmlFor="search-radius">Радиус поиска <span>{radius} км</span></label>
            <input
              type="range"
              id="search-radius"
              min="0.5"
              max="50"
              step="0.5"
              value={radius}
              onChange={(e) => handleRadiusChange(parseFloat(e.target.value))}
              aria-label="Радиус поиска в километрах"
              onPointerUp={handleRadiusEnd}
              onKeyUp={(e) => {
                if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key)) {
                  handleRadiusEnd();
                }
              }}
            />
          </div>
        </div>
      </section>
    </>
  );
};
