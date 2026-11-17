import axios from 'axios';
import { PlacesResponse, SearchParams } from './types';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const placesAPI = {
  search: async (params: SearchParams): Promise<PlacesResponse> => {
    const response = await api.get('/places', { params });
    return response.data;
  },

  getById: async (id: string) => {
    const response = await api.get(`/places/${id}`);
    return response.data;
  },
};

export default api;
