const tools = [
  { id: 'search', label: 'Поиск мест', icon: 'M15.5 15.5 21 21 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z' },
  { id: 'filters', label: 'Фильтры поиска', icon: 'M3 5h18l-7 8v5l-4 2v-7Z' },
  { id: 'results', label: 'Список мест', icon: 'M8 5h13 M8 12h13 M8 19h13 M3 5h.01 M3 12h.01 M3 19h.01' },
  { id: 'route', label: 'Автомобильный маршрут', icon: 'M6 17a2 2 0 1 1 0-4h10a3 3 0 0 0 0-6H9 M12 4 9 7l3 3 M8 17h12' },
  { id: 'transit', label: 'Городской транспорт', icon: 'M4 6q0-2 2-2h12q2 0 2 2v12H4Z M4 12h16 M12 4v8 M7 15h1 M16 15h1 M6 18v3 M18 18v3' },
  { id: 'walk', label: 'Прогулка под тебя', icon: 'M13 5a2 2 0 1 0 0-.01 M7 12l4-3 3 3h4 M11 9l-1 6-4 5 M10 15l4 2 2 4' },
  { id: 'museums', label: 'Музейные челленджи', icon: 'M3 9 12 4l9 5H3 M5 19h14 M7 10v7 M12 10v7 M17 10v7' },
  { id: 'credits', label: 'Источники данных', icon: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z M12 11v6 M12 7h.01' },
] as const;

export type MapPanel = (typeof tools)[number]['id'];

interface MapToolsProps {
  activePanel: MapPanel | null;
  onToggle: (panel: MapPanel) => void;
  geoLoading: boolean;
  onLocate: () => void;
}

export function MapTools({ activePanel, onToggle, geoLoading, onLocate }: MapToolsProps) {
  return (
    <div className="map-tools" role="group" aria-label="Инструменты карты">
      <button type="button" className="map-tools__button" aria-label="Моё местоположение"
        disabled={geoLoading} onClick={onLocate}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="7" />
          <circle cx="12" cy="12" r="2" />
          <path d="M12 2v3m0 14v3M2 12h3m14 0h3" />
        </svg>
        <span className="map-tools__hint" aria-hidden="true">Моё местоположение</span>
      </button>
      {tools.map(({ id, label, icon }) => (
        <button
          key={id}
          id={`map-tool-${id}`}
          type="button"
          className="map-tools__button"
          aria-label={label}
          aria-controls={`map-panel-${id}`}
          aria-expanded={activePanel === id}
          onClick={() => onToggle(id)}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={icon} />
          </svg>
          <span className="map-tools__hint" aria-hidden="true">{label}</span>
        </button>
      ))}
    </div>
  );
}
