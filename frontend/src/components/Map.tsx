import React, { useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Circle, Popup, ZoomControl, AttributionControl, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { UserLocationMarker } from './UserLocationMarker';
import type { UserCoords } from '../hooks/useUserLocation';

interface MapProps {
  centerLat: number;
  centerLng: number;
  radius: number;
  places: Array<{ id: string; name: string; latitude: number; longitude: number }>;
  onMarkerClick?: (place: any) => void;
  onCenterChange?: (lat: number, lng: number) => void;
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
  onCenterChange,
  userCoords = null,
}) => {
  const [center, setCenter] = useState<[number, number]>([centerLat, centerLng]);
  const [isDragging, setIsDragging] = useState(false);
  const markerRef = useRef(null);

  // Update center when props change
  React.useEffect(() => {
    setCenter([centerLat, centerLng]);
  }, [centerLat, centerLng]);

  const handleMapClick = (e: any) => {
    const { lat, lng } = e.latlng;
    setCenter([lat, lng]);
    onCenterChange?.(lat, lng);
  };

  const handleMarkerDragStart = () => {
    setIsDragging(true);
  };

  const handleMarkerDragEnd = () => {
    setIsDragging(false);
    if (markerRef.current) {
      const { lat, lng } = (markerRef.current as any).getLatLng();
      setCenter([lat, lng]);
      onCenterChange?.(lat, lng);
    }
  };

  // Red icon for search center marker
  const redIcon = new L.Icon({
    iconUrl:
      'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl:
      'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
  });

  // Component to handle map clicks
  const MapClickHandler: React.FC<{ onMapClick: (e: any) => void }> = ({ onMapClick }) => {
    useMapEvents({
      click: onMapClick,
    });
    return null;
  };
  return (
    <div className="map-container">
      <MapContainer
        center={center}
        zoom={13}
        style={{ height: '100%', width: '100%' }}
        attributionControl={false}
        zoomControl={false}
      >
        <ZoomControl position="bottomright" />
        <AttributionControl prefix={false} />

        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
        />

        <MapClickHandler onMapClick={handleMapClick} />

        {/* Текущая позиция пользователя */}
        <UserLocationMarker coords={userCoords} />

        {/* Center marker - red and draggable */}
        <Marker 
          position={center}
          icon={redIcon}
          draggable={true}
          ref={markerRef}
          eventHandlers={{
            dragstart: handleMarkerDragStart,
            dragend: handleMarkerDragEnd,
          }}
        >
          <Popup>Центр поиска</Popup>
        </Marker>

        {/* Search radius circle */}
        <Circle key={`circle-${radius}`} center={center} radius={radius * 1000} />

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
