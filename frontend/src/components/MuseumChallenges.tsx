import { useEffect, useState } from 'react';
import { checkedOn, getMuseumActivity, museumActivities, museumChallenges, MuseumActivityId } from '../museums';
import './MuseumChallenges.css';

const storagePrefix = 'mapsguide.museums.v1.';
const activityIds = Object.keys(museumActivities) as MuseumActivityId[];
const pointsPerVisit = 10;

function readVisits(): Set<MuseumActivityId> {
  try {
    return new Set(activityIds.filter(id => localStorage.getItem(storagePrefix + id) === '1'));
  } catch {
    return new Set();
  }
}

export function MuseumChallenges() {
  const [visits, setVisits] = useState(readVisits);
  const [saveError, setSaveError] = useState(false);
  const points = visits.size * pointsPerVisit;
  const title = points >= 50 ? 'Знаток музеев' : points >= 20 ? 'Исследователь музеев' : 'Начинающий посетитель';
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Moscow' });

  useEffect(() => {
    const syncVisits = (event: StorageEvent) => {
      if (event.key === null || event.key.startsWith(storagePrefix)) setVisits(readVisits());
    };
    window.addEventListener('storage', syncVisits);
    return () => window.removeEventListener('storage', syncVisits);
  }, []);

  function markVisit(id: MuseumActivityId, visited: boolean) {
    try {
      if (visited) localStorage.setItem(storagePrefix + id, '1');
      else localStorage.removeItem(storagePrefix + id);
      setVisits(readVisits());
      setSaveError(false);
    } catch {
      setSaveError(true);
    }
  }

  return (
    <section className="museum-page" aria-labelledby="museum-heading">
      <h1 id="museum-heading">Музейные челленджи</h1>
      <p>Москва. Выберите тему и отметьте посещённые выставки. Отметки хранятся в этом браузере.</p>
      <div className="museum-summary" role="status">
        <strong>{points} очков</strong>
        <span>Виртуальное звание — {title}</span>
      </div>
      <p>За каждую активность начисляется 10 очков, даже если она есть в нескольких подборках.</p>
      {saveError && <p role="alert">Браузер заблокировал сохранение отметки.</p>}
      <div className="museum-grid">
        {museumChallenges.map(challenge => {
          const completed = challenge.activities.filter(id => visits.has(id)).length;
          return (
            <section className="museum-challenge" key={challenge.title}>
              <h2>{challenge.title}</h2>
              <p>{challenge.description}</p>
              <label className="museum-progress">
                Посещено {completed} из {challenge.activities.length}
                <progress value={completed} max={challenge.activities.length} />
              </label>
              {challenge.activities.map(id => {
                const activity = getMuseumActivity(id);
                const expired = activity.until && today > activity.until;
                return (
                  <article className="museum-activity" key={id}>
                    <h3>{activity.title}</h3>
                    <p>{activity.venue}</p>
                    <p>
                      <strong className={expired ? '' : `museum-access museum-access--${activity.access}`}>
                        {expired ? 'Условия на новые даты не подтверждены' : activity.access === 'free' ? 'Бесплатно' : 'Пушкинская карта'}
                      </strong>
                    </p>
                    <p>{activity.terms}</p>
                    <p className="museum-source">
                      Проверено <time dateTime={checkedOn}>02.12.2026</time>{' · '}
                      <a href={activity.source} target="_blank" rel="noreferrer">Организатор</a>
                      {activity.programSource && <>{' · '}<a href={activity.programSource} target="_blank" rel="noreferrer">Афиша программы</a></>}
                    </p>
                    <label className="museum-visit">
                      <input type="checkbox" checked={visits.has(id)} onChange={event => markVisit(id, event.currentTarget.checked)} />
                      Посетил(а)
                      <span className="museum-sr-only"> — {activity.title}</span>
                    </label>
                  </article>
                );
              })}
            </section>
          );
        })}
      </div>
    </section>
  );
}
