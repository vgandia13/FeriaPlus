import api from './apiService';
import type { LoginRequest } from '../types/LoginRequest';
import type { AuthResponse, UsuarioSesion } from '../types/AuthResponse';
import { UsuarioRegistro } from '@/types/UsuarioRegistro';
import type { UsuarioResponseDTO } from '@/types/UsuarioResponseDTO';

export const AuthService = {
  // El backend deja el JWT en una cookie HttpOnly; aquí solo llega el usuario
  login: async (credentials: LoginRequest): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/login', credentials);
    return response.data;
  },

  // credential es el ID token de Google: lo comprueba el backend y deja su propio JWT en la cookie
  loginGoogle: async (credential: string): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/google', { credential });
    return response.data;
  },

  // Quién es el usuario de la cookie (401 si no hay sesión). También crea la cookie XSRF-TOKEN
  me: async (): Promise<UsuarioSesion> => {
    const response = await api.get<UsuarioSesion>('/auth/me');
    return response.data;
  },

  // JS no puede borrar una cookie HttpOnly: la borra el backend
  logout: async (): Promise<void> => {
    await api.post('/auth/logout');
  },

  register: async (
    credentials: UsuarioRegistro,
  ): Promise<UsuarioResponseDTO> => {
    const response = await api.post<UsuarioResponseDTO>(
      '/auth/register',
      credentials,
    );
    return response.data;
  },
};
