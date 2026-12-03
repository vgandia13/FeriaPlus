import { describe, it, expect } from 'vitest';
import { AxiosError, type AxiosResponse } from 'axios';
import { mensajeDeError } from './errores';

const errorConCuerpo = (data: unknown) =>
  new AxiosError('409', AxiosError.ERR_BAD_REQUEST, undefined, null, {
    status: 409,
    data,
  } as AxiosResponse);

describe('mensajeDeError', () => {
  it('devuelve el detail del ProblemDetail del backend', () => {
    const error = errorConCuerpo({
      status: 409,
      detail: 'El email ya está registrado',
    });
    expect(mensajeDeError(error, 'Por defecto')).toBe(
      'El email ya está registrado',
    );
  });

  it('usa el texto por defecto si no hay detail o no es un error de axios', () => {
    expect(mensajeDeError(errorConCuerpo({}), 'Por defecto')).toBe(
      'Por defecto',
    );
    expect(mensajeDeError(new Error('red caída'), 'Por defecto')).toBe(
      'Por defecto',
    );
  });
});
