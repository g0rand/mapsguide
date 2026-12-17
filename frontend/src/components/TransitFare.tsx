import { useState } from 'react';
import type { MetroTrip } from '../metro';
import { fareSource, transitFare, type Boarding } from '../transitFare';

function Minutes({ label, value, set }: { label: string; value: string; set: (value: string) => void }) {
  return <label className="fare-minutes">{label}
    <input type="number" min="0" step="1" value={value} onChange={event => set(event.target.value)} />
  </label>;
}

export function TransitFare({ trip }: { trip?: MetroTrip }) {
  const [surfaceOnly, setSurfaceOnly] = useState(false);
  const [before, setBefore] = useState(false);
  const [after, setAfter] = useState(false);
  const [toMetro, setToMetro] = useState('20');
  const [afterMetro, setAfterMetro] = useState('5');
  const [gaps, setGaps] = useState<string[]>([]);
  const boardings: Boarding[] = [];
  const intervals = surfaceOnly ? gaps : [before ? toMetro : '0', after ? afterMetro : '0'];
  const valid = intervals.every(text => text.trim() && Number.isSafeInteger(Number(text)) && Number(text) >= 0);
  if (surfaceOnly) {
    let minute = 0;
    boardings.push({ kind: 'surface', minute });
    for (const gap of gaps) {
      minute += Number(gap);
      boardings.push({ kind: 'surface', minute });
    }
  } else if (trip) {
    if (before) boardings.push({ kind: 'surface', minute: 0 });
    const entry = before ? Number(toMetro) : 0;
    boardings.push({ kind: 'metro', minute: entry });
    if (after) boardings.push({ kind: 'surface', minute: entry + trip.seconds / 60 + Number(afterMetro) });
  }
  const fare = valid && boardings.length ? transitFare(boardings) : null;
  return <section className="fare-panel" aria-label="Стоимость поездки">
    <h3>Стоимость поездки</h3>
    <label htmlFor="fare-trip">Виды транспорта</label>
    <select id="fare-trip" value={surfaceOnly ? 'surface' : 'metro'} onChange={e => setSurfaceOnly(e.target.value === 'surface')}>
      <option value="metro">По маршруту метро</option>
      <option value="surface">Только наземный транспорт</option>
    </select>
    {surfaceOnly ? <>
      <p>Первая посадка в автобус, электробус или трамвай включена.</p>
      {gaps.map((gap, i) => <Minutes key={i} label={`До посадки №${i + 2} от предыдущей, мин`} value={gap}
        set={value => setGaps(current => current.map((v, j) => i === j ? value : v))} />)}
      <div className="detail-route-actions">
        <button type="button" className="btn-secondary" onClick={() => setGaps([...gaps, '20'])}>Добавить пересадку</button>
        {gaps.length > 0 && <button type="button" className="btn-secondary" onClick={() => setGaps(gaps.slice(0, -1))}>Убрать последнюю</button>}
      </div>
    </> : trip ? <>
      <label><input type="checkbox" checked={before} onChange={e => setBefore(e.target.checked)} /> Наземный транспорт до метро</label>
      {before && <Minutes label="От посадки до входа в метро, мин" value={toMetro} set={setToMetro} />}
      <label><input type="checkbox" checked={after} onChange={e => setAfter(e.target.checked)} /> Наземный транспорт после метро</label>
      {after && <Minutes label="Время сверх маршрута метро до посадки, включая ожидание, мин" value={afterMetro} set={setAfterMetro} />}
    </> : <p>Выберите две станции для расчёта.</p>}
    {fare && <div className="fare-totals" role="status">
      <span>«Тройка», кошелёк <strong>{fare.troika} ₽</strong></span>
      <span>Банковская карта <strong>{fare.bank} ₽</strong></span>
    </div>}
    {!valid && <p role="status">Введите целое число минут от нуля.</p>}
    <p className="credits">Оценка на одного взрослого по городскому тарифу Москвы с 02.01.2026.
      {' '}Для «Тройки» учтены персонализация и 90 минут от первой оплаты до пересадки.
      {' '}Расчёт охватывает метро и обычные городские маршруты автобусов, электробусов и трамваев.
      {' '}<a href={fareSource} target="_blank" rel="noreferrer">Тарифы Москвы</a>.
    </p>
  </section>;
}
