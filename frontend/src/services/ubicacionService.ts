import api from './apiService';
import type { UbicacionDTO } from '../types/UbicacionDTO';

export const UbicacionService = {
  getAll: async (): Promise<UbicacionDTO[]> => {
    const response = await api.get<UbicacionDTO[]>('/ubicaciones');
    return response.data;
  },
};
