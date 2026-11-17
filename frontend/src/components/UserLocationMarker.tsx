import { useEffect, useMemo } from 'react';
import { Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { UserCoords } from '../hooks/useUserLocation';

interface UserLocationMarkerProps {
  coords: UserCoords | null;
}

const USER_ZOOM = 14;

/**
 * Маркер текущей позиции пользователя.
 * Отдельный divIcon с CSS-пульсацией, без Popup — просто «вы здесь».
 * Центрирует карту на позиции при её появлении.
 */
export const UserLocationMarker: React.FC<UserLocationMarkerProps> = ({ coords }) => {
  const map = useMap();

  const icon = useMemo(
    () =>
      L.divIcon({
        className: 'user-location-marker',
        html: '<span class="user-location-marker__dot"></span>',
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      }),
    []
  );

  useEffect(() => {
    if (coords) {
      map.setView([coords.lat, coords.lng], USER_ZOOM);
    }
  }, [coords, map]);

  if (!coords) return null;

  return <Marker position={[coords.lat, coords.lng]} icon={icon} />;
};
