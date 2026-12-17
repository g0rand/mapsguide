import { metroStations, metroLines, type MetroTrip } from '../metro';
import network from '../moscowMetro.json';
import { TransitFare } from './TransitFare';

const stationOptions = metroStations.map(s =>
  <option key={s.id} value={s.id}>{s.name} — {metroLines.get(s.line)!.name}</option>);

interface Props {
  from: number;
  to: number;
  onChange: (from: number, to: number) => void;
  onShowMap: () => void;
  trip?: MetroTrip;
}

export function MetroPanel({ from, to, onChange, onShowMap, trip }: Props) {
  const same = from > 0 && from === to;
  return (
    <details className="metro-panel">
      <summary>Выбрать станции метро вручную</summary>
      <div className="result-controls">
        <label htmlFor="metro-from">Станция отправления</label>
        <select id="metro-from" value={from} onChange={e => onChange(Number(e.target.value), to)}>
          <option value={0}>Выберите станцию</option>{stationOptions}
        </select>
        <label htmlFor="metro-to">Станция назначения</label>
        <select id="metro-to" value={to} onChange={e => onChange(from, Number(e.target.value))}>
          <option value={0}>Выберите станцию</option>{stationOptions}
        </select>
        <button type="button" className="btn-secondary" disabled={!from || !to || same}
          onClick={() => onChange(to, from)}>Поменять станции местами</button>
      </div>
      <p role="status">{same ? 'Выбрана одна станция. Поездка не нужна.' : trip
        ? `Около ${Math.ceil(trip.seconds / 60)} мин · Пересадок: ${trip.legs.filter(leg => leg.kind !== 'ride').length}`
        : from && to ? 'В этой схеме путь между станциями не найден.' : ''}</p>
      {trip && <ol className="metro-legs" aria-label="Маршрут на метро">
        {trip.legs.map(({ kind, stations }, index) => {
          const first = stations[0], last = stations[stations.length - 1];
          const line = metroLines.get(last.line)!;
          return <li key={index} style={{ borderInlineStartColor: line.color }}>
            <strong>{kind === 'ride' ? line.name : kind === 'street' ? 'Переход по улице' : 'Пересадка'}</strong>
            <p>{first.name} → {last.name}</p>
            {kind === 'ride'
              ? <details><summary>Остановок в пути: {stations.length - 1}</summary>
                  <ol>{stations.slice(1).map(s => <li key={s.id}>{s.name}</li>)}</ol>
                </details>
              : <small>На линию «{line.name}»</small>}
          </li>;
        })}
      </ol>}
      {trip && <button type="button" className="btn-secondary" onClick={onShowMap}>Показать на карте</button>}
      <TransitFare trip={trip} />
      <p className="credits">Путь на карте показан схематично. Время в пути указано без ожидания поезда.
        {' '}<a href="https://mosmetro.ru/metro-map" target="_blank" rel="noreferrer">Схема Московского метрополитена</a>
        {' '}от {network.updated.split('-').reverse().join('.')}.</p>
    </details>
  );
}
