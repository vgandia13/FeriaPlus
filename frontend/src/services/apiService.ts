import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

let _setIsLogged: ((v: boolean) => void) | null = null;
let _setUsuario: ((u: null) => void) | null = null;

export function setAuthCallbacks(
  setIsLogged: (v: boolean) => void,
  setUsuario: (u: null) => void,
) {
  _setIsLogged = setIsLogged;
  _setUsuario = setUsuario;
}

const api = axios.create({
  baseURL: API_URL,
  // El JWT va en una cookie HttpOnly: entre orígenes distintos (5173 -> 8080)
  // el navegador solo la envía y la guarda si la petición lleva credenciales
  withCredentials: true,
  // Copia la cookie XSRF-TOKEN en la cabecera X-XSRF-TOKEN también entre orígenes distintos
  withXSRFToken: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const esAuth = error.config?.url?.startsWith('/auth');
    if (status === 401 && !esAuth) {
      _setIsLogged?.(false);
      _setUsuario?.(null);
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);

export default api;
