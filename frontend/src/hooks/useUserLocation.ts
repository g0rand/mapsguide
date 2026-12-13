import { useCallback, useEffect, useRef, useState } from 'react';

export interface UserCoords { lat: number; lng: number }

const maxAccuracyMeters = 500;
const manualStart = ' Выберите старт на карте или повторите запрос.';

export function useUserLocation() {
  const [coords, setCoords] = useState<UserCoords | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const generation = useRef(0);
  const deadline = useRef<number>();
  const cancel = useCallback(() => {
    generation.current++;
    window.clearTimeout(deadline.current);
    setLoading(false);
    setError('');
  }, []);
  const request = useCallback(() => {
    window.clearTimeout(deadline.current);
    const id = ++generation.current;
    setError('');
    const finish = (message = '') => {
      if (generation.current !== id) return false;
      generation.current++;
      window.clearTimeout(deadline.current);
      setLoading(false);
      setError(message);
      return true;
    };
    if (!window.isSecureContext) {
      finish('Для геолокации откройте сайт по HTTPS.' + manualStart);
      return;
    }
    if (!navigator.geolocation) {
      finish('Этот браузер не предоставляет геолокацию.' + manualStart);
      return;
    }
    setLoading(true);
    const timeoutMessage = 'Не удалось определить позицию за отведённое время.' + manualStart;
    // The browser timeout may exclude time spent waiting for permission.
    deadline.current = window.setTimeout(() => finish(timeoutMessage), 20000);
    try {
      navigator.geolocation.getCurrentPosition(({ coords: position }) => {
        const { latitude, longitude, accuracy } = position;
        if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > maxAccuracyMeters) {
          finish('Позиция слишком неточная для старта маршрута.' + manualStart);
          return;
        }
        if (finish()) setCoords({ lat: latitude, lng: longitude });
      }, failure => {
        if (failure.code === 3) {
          finish(timeoutMessage);
          return;
        }
        const reason = failure.code === 1
          ? 'Проверьте разрешение на геолокацию для сайта и службы местоположения устройства.'
          : 'Устройство не смогло определить позицию.';
        finish(reason + manualStart);
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
    } catch {
      finish('Браузер не смог запустить геолокацию.' + manualStart);
    }
  }, []);
  useEffect(() => () => {
    generation.current++;
    window.clearTimeout(deadline.current);
  }, []);
  return { coords, loading, error, request, cancel };
}
