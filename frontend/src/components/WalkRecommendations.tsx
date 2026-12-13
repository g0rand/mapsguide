import { useState } from 'react';
import type { PlaceWithDistance } from '../types';
import {
  emptyWalkProfile, parseWalkProfile, rankWalk, walkCategories, walkCategory, WALK_STORAGE_KEY,
} from '../walk';
import type { WalkMark, WalkProfile } from '../walk';
import { WalkPlanner, type WalkStartControls } from './WalkPlanner';

interface WalkRecommendationsProps extends WalkStartControls {
  hidden: boolean;
  places: PlaceWithDistance[];
  loading: boolean;
  error?: string;
  warning?: string;
  onSelectPlace: (place: PlaceWithDistance) => void;
}

export function WalkRecommendations({ hidden, places, loading, error, warning, onSelectPlace, ...walkStart }: WalkRecommendationsProps) {
  const [profile, setProfile] = useState(() => {
    try {
      return parseWalkProfile(localStorage.getItem(WALK_STORAGE_KEY));
    } catch {
      return emptyWalkProfile;
    }
  });
  const [storageError, setStorageError] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [minutes, setMinutes] = useState(60);
  const recommendations = hidden ? [] : rankWalk(places, profile);
  const personalized = profile.interests.length > 0 || profile.marks.length > 0;

  function updateProfile(next: WalkProfile, message: string) {
    setProfile(next);
    setAnnouncement(message);
    try {
      if (next.interests.length || next.marks.length) {
        localStorage.setItem(WALK_STORAGE_KEY, JSON.stringify(next));
      } else {
        localStorage.removeItem(WALK_STORAGE_KEY);
      }
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }

  function removeMark(id: string) {
    updateProfile({ ...profile, marks: profile.marks.filter((mark) => mark.id !== id) }, 'Отметка снята');
  }

  function markPlace(place: PlaceWithDistance, kind: WalkMark['kind']) {
    const mark = { id: place.id, name: place.name, category: walkCategory(place), kind };
    const marks = [...profile.marks.filter((entry) => entry.id !== place.id), mark];
    updateProfile({ ...profile, marks }, kind === 'saved' ? 'Место сохранено' : 'Место скрыто из подборки');
  }

  return (
    <section className="walk-panel" aria-label="Прогулка под тебя">
      <details>
        <summary>Мои интересы</summary>
        <fieldset className="walk-interests" aria-label="Категории интересов">
          {walkCategories.map(({ id, label }) => (
            <label key={id}>
              <input
                type="checkbox"
                checked={profile.interests.includes(id)}
                onChange={(event) => {
                  const interests = event.target.checked
                    ? [...profile.interests, id] : profile.interests.filter((interest) => interest !== id);
                  updateProfile({ ...profile, interests }, 'Интересы обновлены');
                }}
              />
              {label}
            </label>
          ))}
        </fieldset>
      </details>
      {profile.marks.length > 0 && (
        <details>
          <summary>Мои отметки ({profile.marks.length})</summary>
          <ul className="walk-marks">
            {profile.marks.map(({ id, name, kind }) => (
              <li key={id}>
                <span>{name} · {kind === 'saved' ? 'Сохранено' : 'Не интересно'}</span>
                <button type="button" onClick={() => removeMark(id)} aria-label={`Снять отметку — ${name}`}>
                  Снять отметку
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      {personalized && (
        <button type="button" onClick={() => updateProfile(emptyWalkProfile, 'Персонализация сброшена')}>
          Сбросить персонализацию
        </button>
      )}
      <p className="walk-status" role="status">{storageError
        ? 'Не удалось сохранить изменения в браузере.'
        : announcement || (personalized ? '' : 'Обычная подборка поблизости')}</p>
      {warning && <p role="status">{warning}</p>}
      {loading && <p>Загрузка мест…</p>}
      {error && <p role="alert">{error}</p>}
      <WalkPlanner key={JSON.stringify([walkStart.start.lat, walkStart.start.lng, walkStart.radius, profile])}
        {...walkStart} places={places} disabled={loading || !!error} profile={profile}
        onSelectPlace={onSelectPlace} minutes={minutes} onMinutesChange={setMinutes} />
      {!hidden && !loading && !error && !recommendations.length && (
        <p>{places.length ? 'Все места в этом районе скрыты. Отметки можно снять в разделе «Мои отметки».' : 'Мест поблизости не найдено.'}</p>
      )}
      <h3>Рекомендации поблизости</h3>
      <ol className="walk-cards" aria-label="Рекомендации">
        {recommendations.map(({ place, reason, saved }) => (
          <li key={place.id} className="walk-card">
            <h4><button type="button" className="walk-place" onClick={() => onSelectPlace(place)}>{place.name}</button></h4>
            <p>{reason} · {place.distance_km.toFixed(1)} км</p>
            <div className="walk-actions">
              <button type="button" onClick={() => saved ? removeMark(place.id) : markPlace(place, 'saved')}>
                {saved ? 'Снять отметку' : 'Сохранить'}
              </button>
              <button type="button" onClick={(event) => {
                markPlace(place, 'hidden');
                const panel = event.currentTarget.closest('.walk-panel');
                panel?.querySelector<HTMLElement>('summary')?.focus({ preventScroll: true });
              }}>Не интересно</button>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
