import React, { useMemo, useState } from 'react';

type SourceKind = { name: string; domain: string; description: string; buildUrl: (query: string) => string };
const SOURCES: SourceKind[] = [
  { name: 'Официальный сайт', domain: 'Сайт заведения или парка', description: 'Адрес, часы, правила посещения и контакты', buildUrl: q => `https://www.google.com/search?q=${encodeURIComponent(`${q} официальный сайт`)}` },
  { name: 'Яндекс Карты', domain: 'yandex.ru/maps', description: 'Адрес, режим работы, телефон и отзывы', buildUrl: q => `https://yandex.ru/maps/?text=${encodeURIComponent(q)}` },
  { name: '2ГИС', domain: '2gis.ru', description: 'Карточка организации, часы и контакты', buildUrl: q => `https://2gis.ru/search/${encodeURIComponent(q)}` },
  { name: 'Официальные соцсети', domain: 'VK / Telegram', description: 'Анонсы, временные изменения и новости', buildUrl: q => `https://www.google.com/search?q=${encodeURIComponent(`${q} VK Telegram официальный`)}` },
  { name: 'Афиша', domain: 'afisha.ru', description: 'События, описание и билеты', buildUrl: q => `https://www.afisha.ru/search/?query=${encodeURIComponent(q)}` },
  { name: 'KudaGo', domain: 'kudago.com', description: 'События и редакционные описания', buildUrl: q => `https://www.google.com/search?q=${encodeURIComponent(`site:kudago.com ${q}`)}` },
  { name: 'Time Out Москва', domain: 'timeout.ru', description: 'Гиды, события и подборки', buildUrl: q => `https://www.google.com/search?q=${encodeURIComponent(`site:timeout.ru ${q}`)}` },
  { name: 'Restoclub', domain: 'restoclub.ru', description: 'Кафе, бары, рестораны и отзывы', buildUrl: q => `https://www.google.com/search?q=${encodeURIComponent(`site:restoclub.ru ${q}`)}` },
  { name: 'Tripadvisor', domain: 'tripadvisor.ru', description: 'Отзывы путешественников и рейтинг', buildUrl: q => `https://www.tripadvisor.ru/Search?q=${encodeURIComponent(q)}` },
  { name: 'Туристический портал Москвы', domain: 'moscowseasons.com', description: 'Достопримечательности и маршруты', buildUrl: q => `https://www.google.com/search?q=${encodeURIComponent(`site:moscowseasons.com ${q}`)}` },
  { name: 'Профильные СМИ', domain: 'Новости и публикации', description: 'Открытие, реставрация и изменения', buildUrl: q => `https://www.google.com/search?q=${encodeURIComponent(`${q} Москва открытие реставрация новости`)}` },
];

export const SourceResearchPanel: React.FC = () => {
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState('');
  const [claim, setClaim] = useState('Адрес, режим работы и ключевые факты');
  const rows = useMemo(() => searched ? SOURCES.map(source => ({ source, url: source.buildUrl(searched) })) : [], [searched]);
  return <section className="source-research" aria-labelledby="source-research-title">
    <div className="source-research__intro"><p className="eyebrow">Проверяемая справка</p><h2 id="source-research-title">Источники по месту</h2><p>Введите название места в Москве. Для каждой площадки откроется отдельный поиск. Добавляйте в итог только факты, которые подтверждены открытой страницей источника.</p></div>
    <form className="source-search" onSubmit={e => { e.preventDefault(); if (query.trim()) setSearched(query.trim()); }}><label htmlFor="source-place">Место</label><div className="source-search__row"><input id="source-place" type="text" value={query} onChange={e => setQuery(e.target.value)} placeholder="Например, парк Зарядье" /><button type="submit" disabled={!query.trim()}>Сформировать поиск</button></div><label htmlFor="source-claim">Что проверяем</label><input id="source-claim" type="text" value={claim} onChange={e => setClaim(e.target.value)} /></form>
    {!searched && <div className="source-empty">После поиска здесь появится таблица с адресом, режимом работы, сайтом и ключевыми фактами.</div>}
    {searched && <div className="source-table-wrap"><div className="source-table-meta"><strong>{searched}</strong><span>Проверено источников: 0 из {rows.length}</span></div><table className="source-table"><thead><tr><th>Место</th><th>Утверждение</th><th>Источник</th><th>Ссылка</th><th>Статус проверки</th></tr></thead><tbody>{rows.map(({ source, url }) => <tr key={source.name}><td>{searched}</td><td>{claim || 'Адрес, режим работы и ключевые факты'}</td><td><strong>{source.name}</strong><small>{source.domain}<br />{source.description}</small></td><td><a href={url} target="_blank" rel="noreferrer">Открыть источник</a></td><td><span className="verification-status verification-status--pending">не подтверждено</span></td></tr>)}</tbody></table><p className="source-note">Статус меняется вручную после проверки страницы. Если достоверная страница не найдена, оставьте «не подтверждено».</p></div>}
  </section>;
};
