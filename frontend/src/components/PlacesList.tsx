import React, { useState } from 'react';
import { placeCategory } from '../placeCategory';
import { defaultFilters, resultCategories, type ResultFilters } from '../resultSearch';
import { PlaceWithDistance } from '../types';

interface PlacesListProps {
  places: PlaceWithDistance[];
  total: number;
  filters: ResultFilters;
  onFiltersChange: (filters: ResultFilters) => void;
  link: string;
  loading: boolean;
  error?: string;
  warning?: string;
  onSelectPlace: (place: PlaceWithDistance) => void;
}

function ShareSearch({ link }: { link: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle');
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  }
  return (
    <div className="share-search">
      <button type="button" className="btn-secondary" onClick={copy}>Поделиться поиском</button>
      <span role="status">{status === 'copied' && 'Ссылка скопирована'}</span>
      {status === 'manual' && <label>Скопируйте ссылку
        <input readOnly value={link} onFocus={event => event.target.select()} autoFocus />
      </label>}
    </div>
  );
}

export const PlacesList: React.FC<PlacesListProps> = ({
  places,
  total,
  filters,
  onFiltersChange,
  link,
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

  if (total === 0) {
    return (
      <div className="places-list">
        {warning && <div className="warning" role="status">{warning}</div>}
        <div className="empty" role="status"><strong>Мест не найдено</strong><br />Увеличьте радиус или выберите другую точку на карте.</div>
        <ShareSearch key={link} link={link} />
      </div>
    );
  }

  return (
    <div className="places-list">
      {warning && <div className="warning" role="status">{warning}</div>}
      <h2 className="results-title">Места рядом <span role="status">{places.length === total ? total : `${places.length} из ${total}`}</span></h2>
      <div className="result-controls">
        <label>Название места
          <input type="search" value={filters.query} maxLength={120} placeholder="Например, Эрмитаж"
            onChange={event => onFiltersChange({ ...filters, query: event.target.value })} />
        </label>
        <div className="result-selects">
          <div>
            <label htmlFor="result-category">Категория</label>
            <select id="result-category" value={filters.category} onChange={event => onFiltersChange({ ...filters, category: event.target.value })}>
              <option value="">Все категории</option>
              {resultCategories.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="result-sort">Порядок</label>
            <select id="result-sort" value={filters.sort} onChange={event => onFiltersChange({ ...filters, sort: event.target.value as ResultFilters['sort'] })}>
              <option value="distance">Сначала ближние</option>
              <option value="name">По алфавиту</option>
            </select>
          </div>
        </div>
        {(filters.query || filters.category || filters.sort !== 'distance') &&
          <button type="button" className="result-reset" onClick={() => onFiltersChange(defaultFilters)}>Сбросить настройки списка</button>}
      </div>
      <ShareSearch key={link} link={link} />
      <p className="credits">
        Данные о местах: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© участники OpenStreetMap</a> и каталог MapsGuide
      </p>
      <div className="places-grid">
        {!places.length && <p className="empty" role="status">Совпадений нет. Измените название или категорию.</p>}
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
