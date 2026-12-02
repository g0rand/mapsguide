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
    return <div className="places-list"><div className="loading" role="status">Ищем места в выбранном радиусе…</div></div>;
  }

  if (error) {
    return <div className="places-list"><div className="error" role="alert">Не удалось загрузить места. Попробуйте ещё раз.</div></div>;
  }

  if (places.length === 0) {
    return (
      <div className="places-list">
        {warning && <div className="warning" role="status">{warning}</div>}
        <div className="empty" role="status"><strong>Мест не найдено</strong><br />Увеличьте радиус или выберите другую точку на карте.</div>
      </div>
    );
  }

  return (
    <div className="places-list">
      {warning && <div className="warning" role="status">{warning}</div>}
      <h2 className="results-title">Места рядом <span role="status" aria-label={`Количество мест: ${places.length}`}>{places.length}</span></h2>
      <p className="credits">
        Данные о местах: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© участники OpenStreetMap</a> и каталог MapsGuide
      </p>
      <div className="places-grid">
        {places.map((place) => (
          <button
            type="button"
            key={place.id}
            className="place-card"
            onClick={() => onSelectPlace(place)}
          >
            <span className="place-meta">
              <span className="category">{placeCategory(place).label}</span>
              <span className="distance">{place.distance_km.toFixed(1)} км</span>
            </span>
            <span className="place-name">{place.name}</span>
            {place.localization?.name_method === 'transliteration' && <small>Транслитерация</small>}
            <span className="description">{place.description}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
