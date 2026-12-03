import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { AuthInitializer } from "./AuthInitializer";
import { useData } from "@/contexts/AppContext";
import { AuthService } from "@/services/authService";
import { Rol } from "@/types/Rol";

vi.mock("@/contexts/AppContext", () => ({ useData: vi.fn() }));
vi.mock("@/services/authService", () => ({ AuthService: { me: vi.fn() } }));

const setUsuario = vi.fn();
const setIsLogged = vi.fn();
const setCargando = vi.fn();

describe("AuthInitializer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useData).mockReturnValue({
      setUsuario,
      setIsLogged,
      setCargando,
    } as never);
  });

  it("con la cookie válida rellena el usuario y deja de cargar", async () => {
    const usuario = {
      name: "Ana",
      email: "ana@gmail.com",
      rol: Rol.ROLE_VISITANTE,
    };
    vi.mocked(AuthService.me).mockResolvedValue(usuario);
    render(<AuthInitializer />);

    await waitFor(() => expect(setCargando).toHaveBeenCalledWith(false));
    expect(setUsuario).toHaveBeenCalledWith(usuario);
    expect(setIsLogged).toHaveBeenCalledWith(true);
  });

  it("sin sesión (401) deja de cargar sin marcar la sesión", async () => {
    vi.mocked(AuthService.me).mockRejectedValue(new Error("401"));
    render(<AuthInitializer />);

    await waitFor(() => expect(setCargando).toHaveBeenCalledWith(false));
    expect(setIsLogged).not.toHaveBeenCalled();
  });
});
