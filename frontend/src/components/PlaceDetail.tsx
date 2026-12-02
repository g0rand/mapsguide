import React from 'react';
import { placeCategory } from '../placeCategory';
import { PlaceWithDistance } from '../types';

interface PlaceDetailProps {
  place: PlaceWithDistance | null;
  onDestination: (place: PlaceWithDistance) => void;
  onClose: () => void;
}

export const PlaceDetail: React.FC<PlaceDetailProps> = ({ place, onClose, onDestination }) => {
  if (!place) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>×</button>

        <h2>{place.name}</h2>
        <button className="btn-primary" onClick={() => onDestination(place)}>Выбрать пунктом назначения</button>

        <div className="detail-grid">
          <div>
            <strong>Категория:</strong> {placeCategory(place).label}
          </div>
          <div>
            <strong>Расстояние:</strong> {place.distance_km.toFixed(1)} км
          </div>
          <div>
            <strong>Координаты:</strong> {place.latitude.toFixed(4)}, {place.longitude.toFixed(4)}
          </div>
        </div>

        <div className="detail-section">
          <h3>Описание</h3>
          <p>{place.description}</p>
        </div>

        {place.osm_url && (
          <div className="detail-section">
            <a href={place.osm_url} target="_blank" rel="noreferrer">
              Открыть объект в OpenStreetMap
            </a>
          </div>
        )}

        {place.source_url && (
          <p><a href={place.source_url} target="_blank" rel="noreferrer">Карточка в {place.source}</a></p>
        )}

        {place.what_to_visit && (
          <div className="detail-section">
            <h3>Что посетить</h3>
            <p>{place.what_to_visit}</p>
          </div>
        )}

        {place.why_interesting && (
          <div className="detail-section">
            <h3>Почему это интересно</h3>
            <p>{place.why_interesting}</p>
          </div>
        )}
      </div>
    </div>
  );
};
