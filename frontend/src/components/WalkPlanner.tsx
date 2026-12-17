import { useEffect, useRef, useState } from 'react';
import type { UserCoords } from '../hooks/useUserLocation';
import type { PlaceWithDistance } from '../types';
import { rankWalk, walkCategories, type WalkProfile } from '../walk';
import {
  distance, moveStop, orderedPlanKey, parseWalkRatings, planKey, STOP_MINUTES, stopPoint, suggestWalk, WALK_BUDGETS, WALK_RATINGS_KEY,
  type WalkPlan, type WalkRating, type WalkStop,
} from '../walkPlanner';
import { fetchPedestrianRoute, type PedestrianRoute } from '../walkRouting';
import { placesAPI } from '../api';
import { downloadGpx } from '../gpx';
import type { planWalkTransit } from '../walkTransit';

const transportNames = { metro: 'Метро', tram: 'Трамвай', bus: 'Автобус', walk: 'Пешком', transfer: 'Переход' };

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
  const transitWorker = useRef<Worker>();
  const [transit, setTransit] = useState<ReturnType<typeof planWalkTransit>>();
  const [findingTransit, setFindingTransit] = useState(false);
  const [transitError, setTransitError] = useState('');
  const [mode, setMode] = useState<'walk' | 'transit'>('walk');
  const [searching, setSearching] = useState(false);
  const search = useRef<AbortController>();
  const [alternatives, setAlternatives] = useState<{ plan: WalkPlan; label: string }[]>([]);
  const key = plan && planKey(plan);
  const rating = ratings.find(entry => entry.key === key);
  const walkMinutes = route && Math.ceil(route.seconds / 60);
  const totalMinutes = plan && walkMinutes && walkMinutes + plan.stops.length * STOP_MINUTES;

  useEffect(() => () => {
    search.current?.abort();
    transitWorker.current?.terminate();
    transitWorker.current = undefined;
    request.current?.abort();
    request.current = undefined;
    onRoute([]);
  }, [onRoute]);

  function clearRoute() {
    transitWorker.current?.terminate();
    transitWorker.current = undefined;
    setFindingTransit(false);
    setTransit(undefined);
    request.current?.abort();
    request.current = undefined;
    setRouting(false);
    setRoute(undefined);
    setRouteError('');
    onRoute([]);
  }

  function buildTransit() {
    if (!plan) return;
    setTransitError('');
    setFindingTransit(true);
    const worker = new Worker(new URL('../cityJourney.worker.ts', import.meta.url), { type: 'module' });
    transitWorker.current = worker;
    function finish(walk?: ReturnType<typeof planWalkTransit>, error?: string) {
      if (worker !== transitWorker.current) return;
      worker.terminate();
      transitWorker.current = undefined;
      setFindingTransit(false);
      setTransit(walk);
      setTransitError(error || '');
    }
    worker.onmessage = ({ data }) => finish(data.walk, data.error);
    worker.onerror = () => finish(undefined, 'Не удалось рассчитать поездку. Попробуйте ещё раз.');
    worker.postMessage({ origin: start, now: Date.now(),
      stops: plan.stops.map(({ place }) => ({ ...stopPoint(place), name: place.name })) });
  }

  function accept(next: WalkPlan, label: string) {
    clearRoute();
    seen.current.add(orderedPlanKey(next));
    setPlan(next);
    setMessage(label);
    setAlternatives([]);
    setMode('walk');
  }

  async function chooseWalk() {
    search.current?.abort();
    const controller = new AbortController();
    search.current = controller;
    setAlternatives([]);
    let pool = places, range = radius;
    const find = (budget: number, mixed = false) => suggestWalk(pool, mixed ? { ...profile, interests: ['mixed'] } : profile,
      start, range, budget, ratings, seen.current);
    const local = find(minutes);
    if (local) { accept(local, ''); return; }
    setSearching(true);
    let warning = '';
    try {
      range = Math.min(50, Math.max(radius * 2, radius + 3));
      if (range > radius) {
        setMessage('Ищем места в радиусе ' + range + ' км…');
        try {
          const result = await placesAPI.search({ ...start, radius_km: range }, controller.signal);
          if (controller.signal.aborted) return;
          pool = [...new Map([...places, ...result.places].map(p => [p.id, p])).values()];
        } catch {
          if (controller.signal.aborted) return;
          range = radius;
          warning = 'Расширенный поиск недоступен. ';
        }
      }
      const area = 'Радиус поиска ' + range + ' км.';
      const extended = find(minutes);
      if (extended) { accept(extended, area); return; }
      const offers: typeof alternatives = [];
      const mixed = find(minutes, true);
      if (mixed) offers.push({ plan: mixed, label: 'Разные темы · до ' + minutes + ' мин' });
      for (const budget of WALK_BUDGETS.filter(b => b > minutes)) {
        const longer = find(budget);
        if (longer) { offers.push({ plan: longer, label: 'Выбранная тема · до ' + budget + ' мин' }); break; }
        if (!offers.length) {
          const other = find(budget, true);
          if (other) offers.push({ plan: other, label: 'Разные темы · до ' + budget + ' мин' });
        }
      }
      if (!offers.length) {
        const nearby = rankWalk(pool, profile).filter(({ place }) => distance(start, stopPoint(place)) <= range)
          .sort((a, b) => distance(start, stopPoint(a.place)) - distance(start, stopPoint(b.place)));
        const first = nearby[0];
        const second = first && nearby.find(({ place }) => distance(stopPoint(first.place), stopPoint(place)) >= .02);
        if (second) {
          const pair = { theme: 'mixed', stops: [first, second] };
          if (!seen.current.has(orderedPlanKey(pair)) && !ratings.some(r => !r.liked && r.key === planKey(pair))) {
            offers.push({ plan: pair, label: 'Два ближайших места · без ограничения времени' });
          }
        }
      }
      setAlternatives(offers);
      setMessage(warning + area + (offers.length ? ' Доступны альтернативы:' : ' Других подходящих пар мест нет. Выберите другой старт или измените интересы.'));
    } finally { if (!controller.signal.aborted) setSearching(false); }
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
    setRouteError('');
    const controller = new AbortController();
    request.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    setRouting(true);
    try {
      const next = await fetchPedestrianRoute([start, ...plan.stops.map(stop => stopPoint(stop.place))], controller.signal);
      if (request.current !== controller) return;
      setRoute(next);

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

  useEffect(() => {
    if (plan && plan.stops.length >= 2) { void buildRoute(); buildTransit(); }
  }, [plan]);

  useEffect(() => {
    onRoute(mode === 'transit' && transit ? transit.sections.flatMap(s => s.trip.points) : route?.line ?? []);
  }, [mode, route, transit, onRoute]);

  const estimate = plan && Math.ceil(plan.stops.reduce((km, stop, i) =>
    km + distance(i ? stopPoint(plan.stops[i - 1].place) : start, stopPoint(stop.place)), 0) * 18 + plan.stops.length * STOP_MINUTES);
  const changes = transit && Math.max(0, transit.sections.reduce((n, s) =>
    n + s.trip.legs.filter(l => l.paid || l.mode === 'transfer').length, 0) - 1);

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
          search.current?.abort(); setSearching(false); setAlternatives([]);
          onMinutesChange(Number(event.target.value));
          clearRoute();
          setPlan(undefined);
          setMessage('');
          seen.current.clear();
        }}>
          {WALK_BUDGETS.map(budget => <option key={budget} value={budget}>{budget} мин</option>)}
        </select>
      </label>
      <small>Для расчёта пешего пути координаты остановок передаются в Valhalla.</small>
      {!profile.interests.length && <p>Выберите тему в разделе «Мои интересы».</p>}
      <button type="button" disabled={searching || disabled || pickingStart || geoLoading || !profile.interests.length} onClick={chooseWalk}>
        {plan ? 'Показать другой маршрут' : 'Подобрать прогулку'}
      </button>
      {message && <p role="status">{message}</p>}
      {alternatives.map(a => <button key={a.label} onClick={() => accept(a.plan, message.split(' Доступны')[0] + ' ' + a.label)}>{a.label} · {a.plan.stops.map(s => s.place.name).join(' → ')}</button>)}
      {plan && <>
        <h4>{walkCategories.find(category => category.id === plan.theme)?.label ?? 'Разные темы'}</h4>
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
          <h4>Сравнение с учётом посещений</h4>
          <div className="walk-options">
            <button type="button" aria-pressed={mode === 'walk'} onClick={() => setMode('walk')}>
              Пешком · {totalMinutes ?? estimate} мин{!route && ' (оценка по расстоянию)'} · 0 ₽ · без пересадок
            </button>
            <button type="button" disabled={!transit?.usedTransport} aria-pressed={mode === 'transit'} onClick={() => setMode('transit')}>
              {transit?.usedTransport ? `С транспортом · ${transit.minutes} мин · «Тройка» ${transit.fare.troika} ₽ · банк ${transit.fare.bank} ₽ · пересадок: ${changes}`
                : findingTransit ? 'Рассчитываем транспорт…' : 'Транспортный вариант недоступен'}
            </button>
          </div>
          {routing && <small role="status">Уточняем пешеходный путь по улицам…</small>}
          {routeError && <p role="status">{routeError} <button onClick={buildRoute}>Повторить пеший расчёт</button></p>}
          {transitError && <p role="status">{transitError} <button onClick={buildTransit}>Повторить транспортный расчёт</button></p>}
          {mode === 'transit' && transit && <div>
            <p role="status">{transit.usedTransport ? 'Прогулка с транспортом' : 'Быстрее пройти пешком'} · около {transit.minutes} мин с остановками по {STOP_MINUTES} мин.
              {transit.minutes > minutes && ' Это дольше выбранного времени.'}</p>
            <p>«Тройка» {transit.fare.troika} ₽ · Банковская карта {transit.fare.bank} ₽</p>
            {transit.sections.map(({ name, trip }, i) => <details key={i}>
              <summary>{i + 1}. {name} · {trip.minutes} мин в пути</summary>
              <ol>{trip.legs.map((leg, j) => <li key={j}>{transportNames[leg.mode]} {leg.line} · {leg.from === 'Точка отправления' && i ? transit.sections[i - 1].name : leg.from} → {leg.to}</li>)}</ol>
            </details>)}
            <small>Москва. Наземный транспорт по сохранённому расписанию, время пешком и ожидание метро оценочные.</small>
          </div>}
          {mode === 'walk' && route && <p role="status">
            Пешком {new Intl.NumberFormat('ru', { maximumFractionDigits: 2 }).format(route.meters / 1000)} км · около {walkMinutes} мин в пути.
            {' '}С остановками по {STOP_MINUTES} мин — около {totalMinutes} мин.
            {totalMinutes && totalMinutes > minutes ? ' Это дольше выбранного времени.' : ''}
          </p>}
          {mode === 'walk' && route && <button type="button" onClick={() => downloadGpx('walk', route.line, [
            { ...start, name: 'Старт' }, ...plan.stops.map(({ place }) => ({ ...stopPoint(place), name: place.name })),
          ])}>Скачать GPX</button>}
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
