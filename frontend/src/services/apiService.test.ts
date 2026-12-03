import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import api, { setAuthCallbacks } from './apiService';

// Adaptador falso: en vez de llamar al backend, toda petición responde 401
const responde401 = async (config: InternalAxiosRequestConfig) => {
  const response = {
    status: 401,
    statusText: '',
    data: {},
    headers: {},
    config,
  } as AxiosResponse;
  throw new AxiosError(
    '401',
    AxiosError.ERR_BAD_REQUEST,
    config,
    null,
    response,
  );
};

describe('interceptor de 401', () => {
  const setIsLogged = vi.fn();
  const setUsuario = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    setAuthCallbacks(setIsLogged, setUsuario);
  });

  it('un 401 en /auth/login no cierra la sesión', async () => {
    await expect(
      api.post('/auth/login', {}, { adapter: responde401 }),
    ).rejects.toThrow();
    expect(setIsLogged).not.toHaveBeenCalled();
  });

  it('un 401 en otra ruta cierra la sesión', async () => {
    await expect(
      api.get('/perfil/me', { adapter: responde401 }),
    ).rejects.toThrow();
    expect(setIsLogged).toHaveBeenCalledWith(false);
    expect(setUsuario).toHaveBeenCalledWith(null);
  });
});
describe('cookies de sesión', () => {
  // Sin estas dos opciones el navegador no guarda/envía la cookie "token"
  // ni axios copia XSRF-TOKEN en la cabecera: todos los POST darían 403
  it('axios envía credenciales y la cabecera CSRF', () => {
    expect(api.defaults.withCredentials).toBe(true);
    expect(api.defaults.withXSRFToken).toBe(true);
  });
});
