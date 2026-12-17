import React, { useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Circle, CircleMarker, Popup, ZoomControl, Polyline, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import categories from '../../../place-categories.json';
import { placeCategory } from '../placeCategory';
import { journeyColors, type JourneyLeg } from '../cityJourney';

const icons = new globalThis.Map([...categories, { id: 'other', icon: '•' }].map(({ id, icon }) => [
  id, L.divIcon({
    className: 'place-pin place-pin--' + id,
    html: '<span aria-hidden="true">' + icon + '</span>',
    iconSize: [30, 30], iconAnchor: [15, 15],
  }),
]));

function RouteLine({ points, legs }: { points: [number, number][]; legs?: JourneyLeg[] }) {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  useEffect(() => {
    if (points.length) map.fitBounds(points, { padding: [24, 24] });
  }, [points, map]);
  if (legs) return <>{legs.map((leg, index) => <Polyline key={index} interactive={false} positions={leg.points}
    pathOptions={{ color: journeyColors[leg.mode], dashArray: leg.mode === 'walk' || leg.mode === 'transfer' ? '5 7' : undefined,
      weight: 5 }} />)}</>;
  return points.length ? <Polyline positions={points} interactive={false} /> : null;
}

import { UserLocationMarker } from './UserLocationMarker';
import type { PlaceWithDistance } from '../types';
import type { UserCoords } from '../hooks/useUserLocation';

interface MapProps {
  centerLat: number;
  centerLng: number;
  radius: number;
  places: PlaceWithDistance[];
  onMarkerClick?: (place: PlaceWithDistance) => void;
  onCenterChange: (lat: number, lng: number) => void;
  start: UserCoords | null;
  destination: UserCoords | null;
  route: [number, number][];
  journeyLegs?: JourneyLeg[];
  onPick?: (lat: number, lng: number) => void;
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

const searchCenterIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function MapCenter({
  lat, lng, onSelect, onDrop,
}: UserCoords & { onSelect: MapProps['onCenterChange']; onDrop: MapProps['onCenterChange'] }) {
  const position = useMemo(() => L.latLng(lat, lng), [lat, lng]);
  const droppedPoint = useRef<L.LatLng | null>(null);
  const map = useMapEvents({
    click: ({ latlng }) => {
      const wrapped = latlng.wrap();
      onSelect(wrapped.lat, wrapped.lng);
    },
  });
  useEffect(() => {
    const drop = droppedPoint.current;
    droppedPoint.current = null;
    // The drop already started its own pan. The search update only confirms the coordinates.
    if (drop?.lat === position.lat && drop.lng === position.lng) return;
    map.panTo(position, { animate: false });
  }, [map, position]);

  return (
    <Marker
      position={position}
      icon={searchCenterIcon}
      draggable
      autoPanOnFocus={false}
      zIndexOffset={1000}
      eventHandlers={{
        dragstart: () => map.stop(),
        dragend: ({ target }) => {
          const point = (target as L.Marker).getLatLng().wrap();
          droppedPoint.current = point;
          map.panTo(point, {
            animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
            duration: 0.35,
          });
          onDrop(point.lat, point.lng);
        },
      }}
    >
      <Popup>Центр поиска</Popup>
    </Marker>
  );
}

export const Map: React.FC<MapProps> = ({
  centerLat,
  centerLng,
  radius,
  places,
  onMarkerClick,
  onCenterChange,
  start, destination, route, journeyLegs, onPick, userCoords = null,
}) => {
  return (
    <div className="map-container">
      <MapContainer
        center={[centerLat, centerLng]}
        zoom={13}
        style={{ height: '100%', width: '100%' }}
        preferCanvas
        worldCopyJump
        zoomControl={false}
      >
        <MapCenter lat={centerLat} lng={centerLng} onSelect={onPick || onCenterChange} onDrop={onCenterChange} />
        <ZoomControl position="bottomright" />

        <TileLayer
          attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Текущая позиция пользователя */}
        <UserLocationMarker coords={userCoords} />
        <RouteLine points={route} legs={journeyLegs} />
        {start && <CircleMarker center={start} radius={10} color="#075985" fillOpacity={0.35} interactive={false}><Tooltip permanent direction="left">Старт</Tooltip></CircleMarker>}
        {destination && <CircleMarker center={destination} radius={8} color="green" fillOpacity={1} interactive={false}><Tooltip permanent>Назначение</Tooltip></CircleMarker>}

        {/* Search radius circle */}
        <Circle center={[centerLat, centerLng]} radius={radius * 1000} interactive={false} />

        {/* Place markers */}
        {places.map(place => {
          const category = placeCategory(place);
          const name = place.localization?.name_method === 'transliteration' ? place.name + ' (транслитерация)' : place.name;
          const label = name + ' — ' + category.label;
          const select = () => onPick ? onPick(place.latitude, place.longitude) : onMarkerClick?.(place);
          return (
            <Marker key={place.id} icon={icons.get(category.id)} title={label} alt={label}
              position={[place.latitude, centerLng + ((((place.longitude - centerLng) + 540) % 360) - 180)]}
              eventHandlers={{ click: select, keypress: ({ originalEvent }) => {
                if (originalEvent.key === 'Enter' || originalEvent.key === ' ') {
                  originalEvent.preventDefault();
                  select();
                }
              } }}>
              <Tooltip>{label}</Tooltip>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};
