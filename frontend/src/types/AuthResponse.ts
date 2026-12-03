import type { Rol } from './Rol';

export interface UsuarioSesion {
  name: string;
  email: string;
  rol: Rol;
}

// El token ya no viene en el body: va en la cookie HttpOnly "token"
export interface AuthResponse {
  usuario: UsuarioSesion;
}
