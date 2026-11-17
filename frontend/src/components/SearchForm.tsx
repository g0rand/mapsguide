import React, { useState } from 'react';

interface SearchFormProps {
  onSearch: (lat: number, lng: number, radius: number) => void;
  loading: boolean;
}

export const SearchForm: React.FC<SearchFormProps> = ({ onSearch, loading }) => {
  const [address, setAddress] = useState('');
  const [radius, setRadius] = useState(5);

  // Moscow center as default
  const [lat, setLat] = useState(55.7539);
  const [lng, setLng] = useState(37.6208);

  const handleSearch = () => {
    if (lat && lng && radius) {
      onSearch(lat, lng, radius);
    }
  };

  const handleDefaultLocation = () => {
    setLat(55.7539);
    setLng(37.6208);
    setAddress('Red Square, Moscow');
  };

  return (
    <div className="search-form">
      <h2>Find Places</h2>

      <div className="form-group">
        <label>Location (Lat, Lng)</label>
        <div className="coords-input">
          <input
            type="number"
            step="0.0001"
            value={lat}
            onChange={(e) => setLat(parseFloat(e.target.value))}
            placeholder="Latitude"
          />
          <input
            type="number"
            step="0.0001"
            value={lng}
            onChange={(e) => setLng(parseFloat(e.target.value))}
            placeholder="Longitude"
          />
        </div>
        <button type="button" onClick={handleDefaultLocation} className="btn-secondary">
          Use Red Square, Moscow
        </button>
      </div>

      <div className="form-group">
        <label>Search Radius: {radius} km</label>
        <input
          type="range"
          min="0.5"
          max="50"
          step="0.5"
          value={radius}
          onChange={(e) => setRadius(parseFloat(e.target.value))}
        />
      </div>

      <button
        onClick={handleSearch}
        disabled={loading}
        className="btn-primary"
      >
        {loading ? 'Searching...' : 'Search'}
      </button>
    </div>
  );
};
