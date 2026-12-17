import React, { useEffect, useRef } from 'react';
import { placeCategory } from '../placeCategory';
import { PlaceWithDistance } from '../types';

interface PlaceDetailProps {
  place: PlaceWithDistance | null;
  onDestination: (place: PlaceWithDistance, fromUser: boolean) => void;
  onClose: () => void;
  onTransit: (place: PlaceWithDistance) => void;
  onRate?: (place: PlaceWithDistance, kind: 'liked' | 'disliked') => void;
}

export const PlaceDetail: React.FC<PlaceDetailProps> = ({ place, onClose, onDestination, onRate, onTransit }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!place || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [place]);

  if (!place) return null;
  const closeDetails = () => {
    dialogRef.current?.close();
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal-content"
      aria-labelledby="place-detail-title"
      onCancel={(event) => {
        event.preventDefault();
        closeDetails();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeDetails();
      }}
    >
      <div className="modal-body">
        <button type="button" className="modal-close" aria-label="Закрыть карточку" onClick={closeDetails}>×</button>

        <h2 id="place-detail-title">{place.name}</h2>
        {place.localization?.name_method === 'transliteration' && <p>Автоматическая транслитерация</p>}
        {place.localization && place.localization.original_name !== place.name && (
          <p>Исходное название — {place.localization.original_name}</p>
        )}
        <div className="detail-route-actions">
          <button type="button" className="btn-primary" onClick={() => { dialogRef.current?.close(); onTransit(place); }}>Общественным транспортом от меня</button>
          <button type="button" className="btn-secondary" onClick={() => { dialogRef.current?.close(); onDestination(place, true); }}>На машине от меня</button>
          <button type="button" className="btn-secondary" onClick={() => { dialogRef.current?.close(); onDestination(place, false); }}>Выбрать пунктом назначения</button>

        </div>
        {onRate && <div className="detail-route-actions" aria-label="Оценка места">
          <button type="button" className="btn-secondary" onClick={() => onRate(place, 'liked')}>Нравится</button>
          <button type="button" className="btn-secondary" onClick={() => onRate(place, 'disliked')}>Не моё</button>
        </div>}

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
          {place.localization?.description_method === 'category_location' && (
            <p>По категории и местоположению</p>
          )}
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
    </dialog>
  );
};
