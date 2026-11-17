import React from 'react';
import { MapContainer, TileLayer, Marker, Circle, Popup, ZoomControl } from 'react-leaflet';
import L from 'leaflet';
import { UserLocationMarker } from './UserLocationMarker';
import type { UserCoords } from '../hooks/useUserLocation';

interface MapProps {
  centerLat: number;
  centerLng: number;
  radius: number;
  places: Array<{ id: string; name: string; latitude: number; longitude: number }>;
  onMarkerClick?: (place: any) => void;
  userCoords?: UserCoords | null;
}

// Fix Leaflet default icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

export const Map: React.FC<MapProps> = ({
  centerLat,
  centerLng,
  radius,
  places,
  onMarkerClick,
  userCoords = null,
}) => {
  return (
    <div className="map-container">
      <MapContainer
        center={[centerLat, centerLng]}
        zoom={13}
        style={{ height: '100%', width: '100%' }}
        attributionControl={false}
        zoomControl={false}
      >
        <ZoomControl position="bottomright" />

        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Текущая позиция пользователя */}
        <UserLocationMarker coords={userCoords} />

        {/* Center marker */}
        <Marker position={[centerLat, centerLng]}>
          <Popup>Центр поиска</Popup>
        </Marker>

        {/* Search radius circle */}
        <Circle key={`circle-${radius}`} center={[centerLat, centerLng]} radius={radius * 1000} />

        {/* Place markers */}
        {places.map((place) => (
          <Marker
            key={place.id}
            position={[place.latitude, place.longitude]}
            eventHandlers={{
              click: () => onMarkerClick?.(place),
            }}
          >
            <Popup>{place.name}</Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};
