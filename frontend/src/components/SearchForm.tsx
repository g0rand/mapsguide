import React, { useEffect, useState } from 'react';
import { requestUserGeolocation } from '../hooks/useUserLocation';

interface SearchFormProps {
  onSearch: (lat: number, lng: number, radius: number) => void;
  loading: boolean;
  radius: number;
  onRadiusChange: (radius: number) => void;
  initialLat?: number;
  initialLng?: number;
  geoLoading?: boolean;
}

export const SearchForm: React.FC<SearchFormProps> = ({
  onSearch,
  loading,
  radius,
  onRadiusChange,
  initialLat = 55.7539,
  initialLng = 37.6208,
  geoLoading = false,
}) => {
  const [address, setAddress] = useState('');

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

  const handleDefaultLocation = () => {
    setLat(55.7539);
    setLng(37.6208);
    setAddress('Красная площадь, Москва');
    onSearch(55.7539, 37.6208, radius);
  };

  const handleRequestGeolocation = () => {
    requestUserGeolocation();
  };

  return (
    <div className="search-form">
      <h2>Поиск мест</h2>

      <div className="form-group">
        <label>Локация (широта, долгота)</label>
        <div className="coords-input">
          <input
            type="number"
            step="0.0001"
            value={lat}
            onChange={(e) => setLat(parseFloat(e.target.value))}
            placeholder="Широта"
          />
          <input
            type="number"
            step="0.0001"
            value={lng}
            onChange={(e) => setLng(parseFloat(e.target.value))}
            placeholder="Долгота"
          />
        </div>
        <button type="button" onClick={handleDefaultLocation} className="btn-secondary">
          Красная площадь, Москва
        </button>
        <button 
          type="button" 
          onClick={handleRequestGeolocation} 
          disabled={geoLoading}
          className="btn-secondary"
        >
          {geoLoading ? 'Определение...' : '📍 Определить местоположение'}
        </button>
      </div>

      <div className="form-group">
        <label>Радиус поиска: {radius} км</label>
        <input
          type="range"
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

      <button
        onClick={handleSearch}
        disabled={loading}
        className="btn-primary"
      >
        {loading ? 'Поиск...' : 'Найти'}
      </button>
    </div>
  );
};
