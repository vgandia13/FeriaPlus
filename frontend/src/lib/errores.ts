import axios from 'axios';

// Devuelve el "detail" del ProblemDetail del backend (RFC 9457) o, si no viene, el texto por defecto
export const mensajeDeError = (error: unknown, porDefecto: string): string => {
  const detalle = axios.isAxiosError(error)
    ? error.response?.data?.detail
    : undefined;
  return typeof detalle === 'string' && detalle ? detalle : porDefecto;
};
