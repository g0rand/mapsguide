import { useEffect, useState } from 'react';

export type GeoStatus = 'idle' | 'loading' | 'success' | 'denied' | 'error';

export interface UserCoords {
  lat: number;
  lng: number;
}

export interface UseUserLocationResult {
  status: GeoStatus;
  coords: UserCoords | null;
  error: string | null;
}

const ASKED_KEY = 'geoloc_asked';

/**
 * Состояние живёт на уровне модуля, а не компонента.
 * Это важно: в dev-режиме React.StrictMode монтирует эффект дважды.
 * Если бы запрос стартовал внутри эффекта и отменялся на cleanup,
 * второй запуск увидел бы флаг «уже спрашивали» и не выполнил запрос вовсе.
 * Здесь первый запуск стартует запрос, а повторный монтаж лишь подписывается
 * на уже идущий запрос и получает результат.
 */
let state: UseUserLocationResult = {
  status: 'idle',
  coords: null,
  error: null,
};

let started = false;

const listeners = new Set<(next: UseUserLocationResult) => void>();

function setState(next: UseUserLocationResult): void {
  state = next;
  listeners.forEach((listener) => listener(next));
}

function readAskedFlag(): boolean {
  try {
    return sessionStorage.getItem(ASKED_KEY) === '1';
  } catch {
    return false;
  }
}

function writeAskedFlag(): void {
  try {
    sessionStorage.setItem(ASKED_KEY, '1');
  } catch {
    // sessionStorage может быть недоступен (private mode и т.п.)
  }
}

function startGeolocation(): void {
  started = true;
  writeAskedFlag();
  setState({ status: 'loading', coords: null, error: null });

  navigator.geolocation.getCurrentPosition(
    (position) => {
      setState({
        status: 'success',
        coords: {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        },
        error: null,
      });
    },
    (geoError) => {
      switch (geoError.code) {
        case 1: // PERMISSION_DENIED
          setState({
            status: 'denied',
            coords: null,
            error: 'Геолокация недоступна — выберите местоположение вручную',
          });
          break;
        case 2: // POSITION_UNAVAILABLE
          setState({
            status: 'error',
            coords: null,
            error: 'Не удалось определить местоположение',
          });
          break;
        case 3: // TIMEOUT
          setState({
            status: 'error',
            coords: null,
            error: 'Определение местоположения заняло слишком много времени',
          });
          break;
        default:
          setState({
            status: 'error',
            coords: null,
            error: 'Не удалось определить местоположение',
          });
      }
    },
    {
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 60000,
    }
  );
}

/**
 * Запрашивает геолокацию по требованию.
 */
export function requestUserGeolocation(): void {
  startGeolocation();
}

/**
 * Запрашивает геолокацию один раз за сессию.
 * Повторный запрос не выполняется, если в sessionStorage уже стоит флаг.
 */
export function useUserLocation(): UseUserLocationResult {
  const [localState, setLocalState] = useState<UseUserLocationResult>(state);

  useEffect(() => {
    const handleChange = (next: UseUserLocationResult) => setLocalState(next);
    listeners.add(handleChange);

    // Синхронизируемся с текущим состоянием модуля (важно для повторного монтажа)
    setLocalState(state);

    if (!started && !readAskedFlag()) {
      if (typeof navigator !== 'undefined' && navigator.geolocation) {
        startGeolocation();
      }
      // Если геолокация не поддерживается — тихо остаёмся в idle
    }

    return () => {
      listeners.delete(handleChange);
    };
  }, []);

  return localState;
}
