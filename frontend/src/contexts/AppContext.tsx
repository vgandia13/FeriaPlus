import { Rol } from "@/types/Rol";
import { createContext, useState, useContext } from "react";

type AppContextType = {
  usuario: UsuarioType | null;
  setUsuario: (u: UsuarioType | null) => void;
  isLogged: boolean;
  setIsLogged: (u: boolean) => void;
  // true hasta que /auth/me responde: hasta entonces no se sabe si hay sesión
  cargando: boolean;
  setCargando: (c: boolean) => void;
};

type UsuarioType = {
  name: string;
  email: string;
  rol: Rol;
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppContextProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  // La sesión vive en la cookie HttpOnly, que JS no puede leer: el estado
  // empieza vacío y lo rellena AuthInitializer preguntando al backend (/auth/me)
  const [usuarioLogeado, setUsuarioLogeado] = useState<UsuarioType | null>(
    null,
  );
  const [isLogged, setIsLogged] = useState(false);
  const [cargando, setCargando] = useState(true);

  return (
    <AppContext.Provider
      value={{
        usuario: usuarioLogeado,
        setUsuario: setUsuarioLogeado,
        isLogged,
        setIsLogged,
        cargando,
        setCargando,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useData debe ser usado dentro de un AppContext.Provider");
  }
  return context;
};
