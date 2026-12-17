import { journeyColors, transfers, type CityJourney } from '../cityJourney';
import { fareSource } from '../transitFare';

export interface JourneyResult { trip?: CityJourney | null; options?: CityJourney[]; updated?: string; error?: string }
const titles = { walk: 'Пешком', metro: 'Метро', tram: 'Трамвай', bus: 'Автобус', transfer: 'Переход' };
const clock = (seconds: number) => new Date(Math.floor(seconds) * 1000).toISOString().slice(11, 16);

interface Props {
  hidden: boolean; destination?: string; locating: boolean; hasOrigin: boolean; geoError: string; picking: boolean;
  result: JourneyResult | null; onLocate: () => void; onPick: () => void; onShowMap: () => void;
  children: React.ReactNode;
  onSelect: (trip: CityJourney) => void;
}
export function CityJourneyPanel({ hidden, destination, locating, hasOrigin, geoError, picking, result, onLocate, onPick, onShowMap, onSelect, children }: Props) {
  const trip = result?.trip;
  const options = result?.options ?? [];
  function choose(score: (route: CityJourney) => number) {
    const sorted = [...options].sort((a, b) => score(a) - score(b) ||
      a.legs[a.legs.length - 1].arrive - b.legs[b.legs.length - 1].arrive);
    onSelect(sorted[0]);
  }
  return <section className="results-panel" id="map-panel-transit" hidden={hidden} aria-labelledby="map-tool-transit">
    <h2 className="results-title">Городской транспорт</h2>
    {children}
    {!destination ? <p>Можно также открыть карточку места и выбрать «Общественным транспортом от меня».</p> : <>
      <p>До места «{destination}»</p>
      <div className="detail-route-actions">
        <button className="btn-secondary" disabled={locating} onClick={onLocate}>От моего местоположения</button>
        <button className="btn-secondary" aria-pressed={picking} onClick={onPick}>Выбрать старт на карте</button>
      </div>
      <p role="status">{picking ? 'Нажмите на карту в точке отправления.' : locating ? 'Определяем местоположение…'
        : geoError || result?.error || (!hasOrigin ? 'Укажите точку отправления.' : result?.trip === null ? 'По доступному расписанию маршрут не найден. Проверьте точку отправления и район поездки.'
          : !trip ? 'Ищем маршрут…' : `Около ${trip.minutes} мин · Прибытие в ${clock(trip.legs[trip.legs.length - 1].arrive)} мск`)}</p>
      {trip && !picking && <>
        {options.length > 1 ? <fieldset className="journey-options">
          <legend>Выбор маршрута</legend>
          <div className="detail-route-actions">
            <button className="btn-secondary" onClick={() => choose(r => r.legs[r.legs.length - 1].arrive)}>Самый быстрый</button>
            <button className="btn-secondary" onClick={() => choose(r => r.fare.troika)}>Дешевле по «Тройке»</button>
            <button className="btn-secondary" onClick={() => choose(r => r.fare.bank)}>Дешевле по банковской карте</button>
            <button className="btn-secondary" onClick={() => choose(transfers)}>Минимум пересадок</button>
          </div>
          {options.map((r, i) => <label key={i}>
            <input type="radio" name="journey-option" checked={r === trip} onChange={() => onSelect(r)} />
            <span><strong>{r.minutes} мин · Пересадок: {transfers(r)}</strong><br />
              {r.legs.filter(l => ['metro', 'bus', 'tram'].includes(l.mode)).map(l => l.line).join(' → ') || 'Пешком'}<br />
              «Тройка» {r.fare.troika} ₽ · Банк {r.fare.bank} ₽</span>
          </label>)}
        </fieldset> : <p>Найден один маршрут · Пересадок: {transfers(trip)}</p>}
        <div className="fare-totals" aria-label="Стоимость поездки">
          <span>«Тройка», кошелёк <strong>{trip.fare.troika} ₽</strong></span>
          <span>Банковская карта <strong>{trip.fare.bank} ₽</strong></span>
        </div>
        <ol className="metro-legs" aria-label="Этапы поездки">{trip.legs.map((leg, i) => <li key={i} style={{ borderInlineStartColor: journeyColors[leg.mode] }}>
          <strong>{titles[leg.mode]} {leg.line}</strong>
          <p>{leg.from} → {leg.to}</p>
          {leg.via && <small>В сторону «{leg.via}»<br /></small>}
          <small>{clock(leg.depart)}–{clock(leg.arrive)} мск
            {leg.wait > 0 && ` · ожидание около ${Math.ceil(leg.wait / 60)} мин`}</small>
        </li>)}</ol>
        <button className="btn-secondary" onClick={onShowMap}>Показать на карте</button>
      </>}
    </>}
    <p className="credits">Москва. Автобусы и трамваи идут по сохранённому расписанию{result?.updated && ' от ' + result.updated.split('-').reverse().join('.')}.
      {' '}Пешие участки и ожидание метро оценочные, путь на карте схематический.
      {' '}Стоимость для одного взрослого по обычному городскому тарифу, «Тройка» персонализирована.
      {' '}<a href="https://mobilitydatabase.org/feeds/gtfs/mdb-3226" target="_blank" rel="noreferrer">Данные расписания</a>
      {' · '}<a href={fareSource} target="_blank" rel="noreferrer">Тарифы</a>.
    </p>
  </section>;
}
