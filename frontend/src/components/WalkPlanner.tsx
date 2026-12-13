import { useEffect, useRef, useState } from 'react';
import type { UserCoords } from '../hooks/useUserLocation';
import type { PlaceWithDistance } from '../types';
import { walkCategories, type WalkProfile } from '../walk';
import {
  moveStop, orderedPlanKey, parseWalkRatings, planKey, STOP_MINUTES, stopPoint, suggestWalk, WALK_BUDGETS, WALK_RATINGS_KEY,
  type WalkPlan, type WalkRating, type WalkStop,
} from '../walkPlanner';
import { fetchPedestrianRoute, type PedestrianRoute } from '../walkRouting';

export interface WalkStartControls {
  start: UserCoords;
  radius: number;
  pickingStart: boolean;
  geoLoading: boolean;
  onPickStart: () => void;
  onLocate: () => void;
  onRoute: (line: [number, number][]) => void;
}

interface WalkPlannerProps extends WalkStartControls {
  places: PlaceWithDistance[];
  disabled: boolean;
  profile: WalkProfile;
  onSelectPlace: (place: PlaceWithDistance) => void;
  minutes: number;
  onMinutesChange: (minutes: number) => void;
}

export function WalkPlanner({
  places, disabled, profile, onSelectPlace, start, radius, pickingStart, geoLoading, onPickStart, onLocate, onRoute,
  minutes, onMinutesChange,
}: WalkPlannerProps) {
  const [plan, setPlan] = useState<WalkPlan>();
  const [message, setMessage] = useState('');
  const [route, setRoute] = useState<PedestrianRoute>();
  const [routing, setRouting] = useState(false);
  const [routeError, setRouteError] = useState('');
  const [ratingMessage, setRatingMessage] = useState('');
  const [ratings, setRatings] = useState(() => {
    try { return parseWalkRatings(localStorage.getItem(WALK_RATINGS_KEY)); }
    catch { return []; }
  });
  const seen = useRef(new Set<string>());
  const request = useRef<AbortController>();
  const key = plan && planKey(plan);
  const rating = ratings.find(entry => entry.key === key);
  const walkMinutes = route && Math.ceil(route.seconds / 60);
  const totalMinutes = plan && walkMinutes && walkMinutes + plan.stops.length * STOP_MINUTES;

  useEffect(() => () => {
    request.current?.abort();
    request.current = undefined;
    onRoute([]);
  }, [onRoute]);

  function clearRoute() {
    request.current?.abort();
    request.current = undefined;
    setRouting(false);
    setRoute(undefined);
    setRouteError('');
    onRoute([]);
  }

  function chooseWalk() {
    const next = suggestWalk(places, profile, start, radius, minutes, ratings, seen.current);
    if (!next) {
      setMessage(plan ? 'Других вариантов по вашим интересам в этом радиусе и на это время нет.' :
        'В этом радиусе и на это время не нашлось двух подходящих остановок одной темы.');
      return;
    }
    clearRoute();
    seen.current.add(orderedPlanKey(next));
    setPlan(next);
    setMessage('');
  }

  function editStops(stops: WalkStop[]) {
    if (!plan) return;
    clearRoute();
    const next = { ...plan, stops };
    if (stops.length >= 2) seen.current.add(orderedPlanKey(next));
    setPlan(next);
    setMessage('');
  }

  async function buildRoute() {
    if (!plan || plan.stops.length < 2) return;
    clearRoute();
    const controller = new AbortController();
    request.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    setRouting(true);
    try {
      const next = await fetchPedestrianRoute([start, ...plan.stops.map(stop => stopPoint(stop.place))], controller.signal);
      if (request.current !== controller) return;
      setRoute(next);
      onRoute(next.line);
    } catch {
      if (request.current === controller) {
        setRouteError('Пешеходный маршрут не удалось получить. Остановки сохранены. Повторите попытку или измените список.');
      }
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) {
        request.current = undefined;
        setRouting(false);
      }
    }
  }

  function saveRatings(next: WalkRating[]) {
    setRatings(next);
    try {
      if (next.length) localStorage.setItem(WALK_RATINGS_KEY, JSON.stringify(next));
      else localStorage.removeItem(WALK_RATINGS_KEY);
      setRatingMessage(next.length ? '' : 'Оценки прогулок сброшены.');
    } catch {
      setRatingMessage('Не удалось записать изменения оценок в браузер.');
    }
  }

  function rate(liked: boolean) {
    if (!plan || !key || rating) return;
    saveRatings([...ratings, { key, theme: plan.theme, liked }]);
  }

  return (
    <div className="walk-planner">
      <h3>Тематическая прогулка</h3>
      <p>Старт и центр радиуса {radius} км · {start.lat.toFixed(4)}, {start.lng.toFixed(4)}</p>
      <div className="walk-actions">
        <button type="button" aria-pressed={pickingStart} onClick={onPickStart}>Выбрать старт на карте</button>
        <button type="button" disabled={geoLoading} onClick={onLocate}>
          {geoLoading ? 'Определяем…' : 'Старт от моего местоположения'}
        </button>
      </div>
      {pickingStart && <p role="status">Нажмите на карту, чтобы задать старт прогулки.</p>}
      <label className="walk-time">
        Время на прогулку
        <select value={minutes} onChange={event => {
          onMinutesChange(Number(event.target.value));
          clearRoute();
          setPlan(undefined);
          setMessage('');
          seen.current.clear();
        }}>
          {WALK_BUDGETS.map(budget => <option key={budget} value={budget}>{budget} мин</option>)}
        </select>
      </label>
      {!profile.interests.length && <p>Выберите тему в разделе «Мои интересы».</p>}
      <button type="button" disabled={disabled || pickingStart || geoLoading || !profile.interests.length} onClick={chooseWalk}>
        {plan ? 'Показать другой маршрут' : 'Подобрать прогулку'}
      </button>
      {message && <p role="status">{message}</p>}
      {plan && <>
        <h4>{walkCategories.find(category => category.id === plan.theme)?.label}</h4>
        <ol className="walk-cards" aria-label="Остановки прогулки">
          {plan.stops.map(({ place, reason }, index) => (
            <li key={place.id} className="walk-card">
              <button type="button" className="walk-place" onClick={() => onSelectPlace(place)}>{place.name}</button>
              <p>{reason} · {place.distance_km.toFixed(1)} км от старта</p>
              <div className="walk-actions">
                <button type="button" aria-label={`Выше — ${place.name}`} disabled={index === 0}
                  onClick={() => editStops(moveStop(plan.stops, index, index - 1))}>Выше</button>
                <button type="button" aria-label={`Ниже — ${place.name}`} disabled={index === plan.stops.length - 1}
                  onClick={() => editStops(moveStop(plan.stops, index, index + 1))}>Ниже</button>
                <button type="button" aria-label={`Удалить — ${place.name}`}
                  onClick={() => editStops(plan.stops.filter(stop => stop.place.id !== place.id))}>Удалить</button>
              </div>
            </li>
          ))}
        </ol>
        {plan.stops.length < 2 ? <p>Для прогулки нужны хотя бы две остановки.</p> : <>
          <small>При построении Valhalla получит координаты старта и остановок.</small>
          <button type="button" disabled={routing || pickingStart || geoLoading} onClick={buildRoute}>
            {routing ? 'Строим пешеходный маршрут…' : 'Построить пешеходный маршрут'}
          </button>
          {routeError && <p role="alert">{routeError}</p>}
          {route && <p role="status">
            Пешком {new Intl.NumberFormat('ru', { maximumFractionDigits: 2 }).format(route.meters / 1000)} км · около {walkMinutes} мин в пути.
            {' '}С остановками по {STOP_MINUTES} мин — около {totalMinutes} мин.
            {totalMinutes && totalMinutes > minutes ? ' Это дольше выбранного времени.' : ''}
          </p>}
          {rating ? <p role="status">Ваша оценка — {rating.liked ? 'нравится' : 'не нравится'}.</p> :
            <div className="walk-feedback">
              <p>Нравится маршрут?</p>
              <div className="walk-actions">
                <button type="button" onClick={() => rate(true)}>Да, нравится</button>
                <button type="button" onClick={() => rate(false)}>Нет, не нравится</button>
              </div>
            </div>}
        </>}
      </>}
      {ratings.length > 0 && <button type="button" onClick={() => saveRatings([])}>Сбросить оценки прогулок</button>}
      {ratingMessage && <p role="status">{ratingMessage}</p>}
    </div>
  );
}
