import axios from 'axios';
import { PlaceCategory, PlacesResponse, SearchParams } from './types';

// Use relative path which works both in dev and production
// In production, Railway serves frontend from same domain
const API_BASE = process.env.NODE_ENV === 'production'
  ? 'https://mapsguide-production.up.railway.app/api'
  : '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const placesAPI = {
  categories: async (): Promise<{ categories: PlaceCategory[] }> => {
    const response = await api.get('/place-categories');
    return response.data;
  },

  search: async (params: SearchParams): Promise<PlacesResponse> => {
    const response = await api.get('/places', {
      params,
      paramsSerializer: (searchParams) => {
        const query = new URLSearchParams();
        Object.entries(searchParams).forEach(([key, value]) => {
          if (Array.isArray(value)) {
            value.forEach((item) => query.append(key, String(item)));
          } else if (value !== undefined && value !== null) {
            query.append(key, String(value));
          }
        });
        return query.toString();
      },
    });
    return response.data;
  },

  getById: async (id: string) => {
    const response = await api.get(`/places/${id}`);
    return response.data;
  },
};

export default api;
