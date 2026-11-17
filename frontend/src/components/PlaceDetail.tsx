import React from 'react';
import { PlaceWithDistance } from '../types';

interface PlaceDetailProps {
  place: PlaceWithDistance | null;
  onClose: () => void;
}

export const PlaceDetail: React.FC<PlaceDetailProps> = ({ place, onClose }) => {
  if (!place) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>×</button>

        <h2>{place.name}</h2>

        <div className="detail-grid">
          <div>
            <strong>Category:</strong> {place.category}
          </div>
          <div>
            <strong>Distance:</strong> {place.distance_km} km away
          </div>
          <div>
            <strong>Coordinates:</strong> {place.latitude.toFixed(4)}, {place.longitude.toFixed(4)}
          </div>
        </div>

        <div className="detail-section">
          <h3>Description</h3>
          <p>{place.description}</p>
        </div>

        {place.what_to_visit && (
          <div className="detail-section">
            <h3>What to Visit</h3>
            <p>{place.what_to_visit}</p>
          </div>
        )}

        {place.why_interesting && (
          <div className="detail-section">
            <h3>Why It's Interesting</h3>
            <p>{place.why_interesting}</p>
          </div>
        )}
      </div>
    </div>
  );
};
