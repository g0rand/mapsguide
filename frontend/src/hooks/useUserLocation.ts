import { useCallback, useEffect, useRef, useState } from 'react';

export interface UserCoords { lat: number; lng: number }

export function useUserLocation() {
  const [coords, setCoords] = useState<UserCoords | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const generation = useRef(0);
  const cancel = useCallback(() => {
    generation.current++;
    setLoading(false);
    setError('');
  }, []);
  const request = useCallback(() => {
    const id = ++generation.current;
    setError('');
    if (!navigator.geolocation) {
      setError('Геолокация недоступна. Выберите старт на карте.');
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(position => {
      if (generation.current !== id) return;
      setLoading(false);
      setCoords({ lat: position.coords.latitude, lng: position.coords.longitude });
    }, failure => {
      if (generation.current !== id) return;
      setLoading(false);
      const reason = failure.code === 1 ? 'Доступ к геолокации запрещён.' :
        failure.code === 3 ? 'Время ожидания истекло.' : 'Геолокация недоступна.';
      setError(reason + ' Выберите старт на карте или повторите запрос.');
    }, { timeout: 10000, maximumAge: 0 });
  }, []);
  useEffect(() => () => { generation.current++; }, []);
  return { coords, loading, error, request, cancel };
}
