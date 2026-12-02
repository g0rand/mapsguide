import React from 'react';
import { placeCategory } from '../placeCategory';
import { PlaceWithDistance } from '../types';

interface PlacesListProps {
  places: PlaceWithDistance[];
  loading: boolean;
  error?: string;
  warning?: string;
  onSelectPlace: (place: PlaceWithDistance) => void;
}

export const PlacesList: React.FC<PlacesListProps> = ({
  places,
  loading,
  error,
  warning,
  onSelectPlace,
}) => {
  if (loading) {
    return <div className="places-list"><div className="loading">Загрузка мест...</div></div>;
  }

  if (error) {
    return <div className="places-list"><div className="error">Ошибка: {error}</div></div>;
  }

  if (places.length === 0) {
    return (
      <div className="places-list">
        {warning && <div className="error" role="status">{warning}</div>}
        <div className="empty">Мест не найдено. Попробуйте увеличить радиус поиска или выбрать другое место.</div>
      </div>
    );
  }

  return (
    <div className="places-list">
      {warning && <div className="error" role="status">{warning}</div>}
      <h3>Найдено {places.length} мест</h3>
      <p style={{ padding: '0 1.5rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
        Данные о местах: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© участники OpenStreetMap</a> и каталог MapsGuide
      </p>
      <div className="places-grid">
        {places.map((place) => (
          <div
            key={place.id}
            className="place-card"
            onClick={() => onSelectPlace(place)}
          >
            <h4>{place.name}</h4>
            <p className="category">{placeCategory(place).label}</p>
            <p className="description">{place.description}</p>
            <p className="distance">📍 {place.distance_km.toFixed(1)} км</p>
          </div>
        ))}
      </div>
    </div>
  );
};
