import { useEffect, useMemo, useState } from 'react';
import type { PlaceWithDistance } from '../types';
import {
  PLAYLIST_EVENT,
  categoryLabel,
  emptyPlaylistProfile,
  rankPlaylist,
  readPlaylistProfile,
  recordPlaylistInteraction,
  writePlaylistProfile,
} from '../playlist';
import type { PlaylistInteractionKind, PlaylistProfile } from '../playlist';

interface PersonalizedPlaylistProps {
  hidden: boolean;
  places: PlaceWithDistance[];
  radius: number;
  loading: boolean;
  error?: string;
  warning?: string;
  onSelectPlace: (place: PlaceWithDistance) => void;
}

function profileSummary(profile: PlaylistProfile): string {
  const positive = profile.interactions.filter(({ kind }) => kind === 'liked' || kind === 'saved').length;
  const negative = profile.interactions.filter(({ kind }) => kind === 'hidden' || kind === 'disliked').length;
  if (!positive && !negative && !profile.interests.length && !profile.dislikedInterests.length) return 'Профиль ещё пуст. Выберите темы или оцените место.';
  return `Профиль учитывает ${positive} положительных и ${negative} отрицательных сигналов`;
}

export function PersonalizedPlaylist({ hidden, places, radius, loading, error, warning, onSelectPlace }: PersonalizedPlaylistProps) {
  const [profile, setProfile] = useState<PlaylistProfile>(() => readPlaylistProfile());
  const [storageError, setStorageError] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const recommendations = useMemo(() => rankPlaylist(places, profile, radius), [places, profile, radius]);
  const personalized = profile.interests.length > 0 || profile.interactions.length > 0;

  useEffect(() => {
    const refresh = () => setProfile(readPlaylistProfile());
    window.addEventListener(PLAYLIST_EVENT, refresh);
    return () => window.removeEventListener(PLAYLIST_EVENT, refresh);
  }, []);

  function updateProfile(next: PlaylistProfile, message: string) {
    setProfile(next);
    setAnnouncement(message);
    setStorageError(!writePlaylistProfile(next));
  }

  function markPlace(place: PlaceWithDistance, kind: PlaylistInteractionKind) {
    if (!recordPlaylistInteraction(place, kind)) {
      setStorageError(true);
      return;
    }
    setProfile(readPlaylistProfile());
    setAnnouncement(kind === 'saved' ? 'Место сохранено в вашем плейлисте.'
      : kind === 'hidden' ? 'Место скрыто из рекомендаций.'
        : kind === 'liked' ? 'Учту, что эта тема вам понравилась.'
          : kind === 'disliked' ? 'Учту, что такие места вам не подходят.' : 'Место добавлено в историю.');
  }

  function resetProfile() {
    updateProfile(emptyPlaylistProfile, 'Профиль и история рекомендаций очищены.');
  }

  function resetHistory() {
    updateProfile({ ...profile, recommendationHistory: [] }, 'История показанных мест очищена.');
  }

  if (hidden) return null;

  return (
    <section className="walk-panel" aria-label="Персональный плейлист мест">
      <header className="playlist-header">
        <div>
          <h2>Плейлист для вас</h2>
          <p className="playlist-summary" role="status">{profileSummary(profile)}</p>
        </div>
        {personalized && <button type="button" className="playlist-reset" onClick={resetProfile}>Сбросить профиль</button>}
      </header>

      <details>
        <summary>Выберите интересы</summary>
        <fieldset className="walk-interests" aria-label="Темы интересов">
          {['landmarks', 'museums', 'culture', 'religious', 'nature', 'sports', 'recreation', 'architecture'].map((id) => (
            <label key={id}>
              <input
                type="checkbox"
                checked={profile.interests.includes(id)}
                onChange={(event) => {
                  const interests = event.target.checked
                    ? [...profile.interests, id]
                    : profile.interests.filter((interest) => interest !== id);
                  updateProfile({ ...profile, interests }, 'Интересы обновлены.');
                }}
              />
              {categoryLabel(id)}
            </label>
          ))}
        </fieldset>
        <p>Неинтересные темы</p>
        <fieldset className="walk-interests" aria-label="Неинтересные темы">
          {['landmarks', 'museums', 'culture', 'religious', 'nature', 'sports', 'recreation', 'architecture'].map((id) => (
            <label key={id}><input type="checkbox" checked={profile.dislikedInterests.includes(id)} onChange={(event) => {
              const dislikedInterests = event.target.checked ? [...profile.dislikedInterests, id] : profile.dislikedInterests.filter((interest) => interest !== id);
              updateProfile({ ...profile, dislikedInterests, interests: profile.interests.filter((interest) => interest !== id) }, 'Неинтересные темы обновлены.');
            }} />{categoryLabel(id)}</label>
          ))}
        </fieldset>
      </details>

      <details>
        <summary>Как формируются рекомендации</summary>
        <p className="playlist-explanation">
          Система складывает понятные сигналы. Выбранная тема даёт приоритет категории, сохранённые и понравившиеся места усиливают похожие категории, скрытые и отрицательно оценённые исключаются, а близкие места получают небольшой бонус. Всё хранится только в браузере.
        </p>
      </details>

      <p className="walk-status" role="status">{storageError
        ? 'Не удалось сохранить профиль в браузере.'
        : announcement || `Подборка в радиусе ${radius} км`}</p>
      {warning && <p role="status">{warning}</p>}
      {loading && <p>Загружаю места…</p>}
      {error && <p role="alert">{error}</p>}

      {!loading && !error && !recommendations.length && (
        <div className="playlist-empty">
          <p>{places.length
            ? 'В текущем радиусе пока нет новых подходящих мест.'
            : 'Сначала выполните поиск, чтобы собрать плейлист.'}</p>
          {profile.recommendationHistory.length > 0 && (
            <button type="button" onClick={resetHistory}>Показать места из истории снова</button>
          )}
        </div>
      )}

      <ol className="walk-cards" aria-label="Персональные рекомендации">
        {recommendations.map(({ place, reason, saved }) => (
          <li key={place.id} className="walk-card">
            <h3>
              <button type="button" className="walk-place" onClick={() => {
                markPlace(place, 'selected');
                onSelectPlace(place);
              }}>{place.name}</button>
            </h3>
            <p className="playlist-reason">{reason}</p>
            <p className="distance">score {Math.round(recommendations.find((item) => item.place.id === place.id)?.score ?? 0)} · {place.distance_km.toFixed(1)} км · {categoryLabel(place.category_group || place.category)}</p>
            <div className="walk-actions" aria-label={`Действия для ${place.name}`}>
              <button type="button" onClick={() => markPlace(place, saved ? 'selected' : 'saved')}>
                {saved ? 'Сохранено' : 'Сохранить'}
              </button>
              <button type="button" onClick={() => markPlace(place, 'liked')}>Нравится</button>
              <button type="button" onClick={() => markPlace(place, 'disliked')}>Не моё</button>
              <button type="button" onClick={() => markPlace(place, 'hidden')}>Скрыть</button>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

