import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import LoginPage from "./LoginPage";
import { useData } from "@/contexts/AppContext";
import { AuthService } from "@/services/authService";
import { Rol } from "@/types/Rol";

vi.mock("@/contexts/AppContext", () => ({ useData: vi.fn() }));
vi.mock("@/services/authService", () => ({
  AuthService: { login: vi.fn(), loginGoogle: vi.fn() },
}));
// El botón real carga el script de Google; aquí basta con simular su respuesta
vi.mock("@react-oauth/google", () => ({
  GoogleLogin: (props: {
    onSuccess: (r: { credential?: string }) => void;
  }) => (
    <button onClick={() => props.onSuccess({ credential: "id-token" })}>
      Google
    </button>
  ),
}));

const setUsuario = vi.fn();
const setIsLogged = vi.fn();

describe("LoginPage con Google", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useData).mockReturnValue({ setUsuario, setIsLogged } as never);
  });

  function pulsarGoogle() {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );
    screen.getByText("Google").click();
  }

  it("envía el ID token al backend y abre la sesión", async () => {
    const usuario = { name: "Ana", email: "ana@gmail.com", rol: Rol.ROLE_VISITANTE };
    vi.mocked(AuthService.loginGoogle).mockResolvedValue({ usuario });
    pulsarGoogle();

    await waitFor(() => expect(setIsLogged).toHaveBeenCalledWith(true));
    expect(AuthService.loginGoogle).toHaveBeenCalledWith("id-token");
    expect(setUsuario).toHaveBeenCalledWith(usuario);
  });

  it("si el backend lo rechaza (401) no abre la sesión", async () => {
    vi.mocked(AuthService.loginGoogle).mockRejectedValue(new Error("401"));
    pulsarGoogle();

    await waitFor(() => expect(AuthService.loginGoogle).toHaveBeenCalled());
    expect(setIsLogged).not.toHaveBeenCalled();
  });
});
