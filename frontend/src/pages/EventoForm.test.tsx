import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import EventoForm from "./EventoForm";
import { EventoService } from "@/services/eventoService";
import { EventoDTO } from "@/types/EventoDTO";

vi.mock("@/services/eventoService", () => ({
  EventoService: { create: vi.fn(), update: vi.fn() },
}));
vi.mock("@/services/ubicacionService", () => ({
  UbicacionService: { getAll: vi.fn().mockResolvedValue([]) },
}));
vi.mock("@/services/categoriaService", () => ({
  CategoriaService: { getAll: vi.fn().mockResolvedValue([]) },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const evento: EventoDTO = {
  id: 7,
  nombre: "Feria",
  fecha: "2026-12-20",
  ubicacion: { id: 3, nombre: "Plaza Mayor", latitud: 40.4, longitud: -3.7 },
};

describe("EventoForm", () => {
  beforeEach(() => vi.clearAllMocks());

  it("al editar envía el evento con su id y la ubicación", async () => {
    vi.mocked(EventoService.update).mockResolvedValue(evento);
    const onSuccess = vi.fn();
    render(<EventoForm evento={evento} onSuccess={onSuccess} />);

    fireEvent.change(screen.getByLabelText("Nombre"), {
      target: { value: "Feria editada" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(EventoService.update).toHaveBeenCalledWith(
      7,
      expect.objectContaining({
        nombre: "Feria editada",
        ubicacion: expect.objectContaining({ id: 3 }),
      }),
    );
    expect(EventoService.create).not.toHaveBeenCalled();
  });

  it("no crea el evento si falta la ubicación", async () => {
    render(<EventoForm onSuccess={vi.fn()} />);

    fireEvent.change(screen.getByLabelText("Nombre"), {
      target: { value: "Nueva feria" },
    });
    fireEvent.change(screen.getByLabelText("Fecha"), {
      target: { value: "2026-12-24" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Crear evento" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Elige una ubicación."),
    );
    expect(EventoService.create).not.toHaveBeenCalled();
  });
});
