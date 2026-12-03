import { useData } from "@/contexts/AppContext";
import { AuthService } from "@/services/authService";
import { setAuthCallbacks } from "@/services/apiService";
import { useEffect } from "react";

export function AuthInitializer() {
  const { setIsLogged, setUsuario, setCargando } = useData();

  useEffect(() => {
    setAuthCallbacks(setIsLogged, setUsuario);
  }, [setIsLogged, setUsuario]);

  // Al arrancar (y en cada F5) pregunta al backend si la cookie es válida.
  // En desarrollo StrictMode lo ejecuta dos veces: es normal ver dos /auth/me
  useEffect(() => {
    void AuthService.me()
      .then((usuario) => {
        setUsuario(usuario);
        setIsLogged(true);
      })
      .catch(() => {
        // 401: no hay sesión; el estado ya empieza vacío
      })
      .finally(() => setCargando(false));
  }, [setIsLogged, setUsuario, setCargando]);

  return null;
}
