import { useEffect, useState, FormEvent } from "react";
import { toast } from "sonner";
import { mensajeDeError } from "@/lib/errores";
import { EventoService } from "@/services/eventoService";
import { UbicacionService } from "@/services/ubicacionService";
import { CategoriaService } from "@/services/categoriaService";
import { EventoDTO } from "@/types/EventoDTO";
import { UbicacionDTO } from "@/types/UbicacionDTO";
import { CategoriaDTO } from "@/types/CategoriaDTO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface EventoFormProps {
  evento?: EventoDTO; // sin evento: crear; con evento: editar
  onSuccess: () => void;
}

const EventoForm = ({ evento, onSuccess }: EventoFormProps) => {
  const editando = evento?.id !== undefined;
  const [datos, setDatos] = useState<Partial<EventoDTO>>(evento ?? {});
  const [ubicaciones, setUbicaciones] = useState<UbicacionDTO[]>([]);
  const [categorias, setCategorias] = useState<CategoriaDTO[]>([]);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    Promise.all([UbicacionService.getAll(), CategoriaService.getAll()])
      .then(([u, c]) => {
        setUbicaciones(u);
        setCategorias(c);
      })
      .catch(() =>
        toast.error("No se pudieron cargar las ubicaciones y categorías."),
      );
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // El Select de ubicación no es un <select> nativo: "required" no lo valida
    if (!datos.ubicacion) {
      toast.error("Elige una ubicación.");
      return;
    }
    try {
      setGuardando(true);
      const dto = datos as EventoDTO;
      if (editando) {
        await EventoService.update(evento.id!, dto);
      } else {
        await EventoService.create(dto);
      }
      toast.success(editando ? "Evento actualizado." : "Evento creado.");
      onSuccess();
    } catch (error) {
      console.error(error);
      toast.error(mensajeDeError(error, "No se pudo guardar el evento."));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="nombre">Nombre</Label>
        <Input
          id="nombre"
          required
          value={datos.nombre ?? ""}
          onChange={(e) => setDatos({ ...datos, nombre: e.target.value })}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="descripcion">Descripción</Label>
        <Textarea
          id="descripcion"
          value={datos.descripcion ?? ""}
          onChange={(e) => setDatos({ ...datos, descripcion: e.target.value })}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="fecha">Fecha</Label>
        {/* type="date" ya da el formato yyyy-MM-dd que espera el backend */}
        <Input
          id="fecha"
          type="date"
          required
          value={datos.fecha ?? ""}
          onChange={(e) => setDatos({ ...datos, fecha: e.target.value })}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="ubicacion">Ubicación</Label>
        <Select
          value={datos.ubicacion?.id?.toString() ?? ""}
          onValueChange={(v) =>
            setDatos({
              ...datos,
              ubicacion: ubicaciones.find((u) => u.id === Number(v)),
            })
          }
        >
          <SelectTrigger id="ubicacion">
            <SelectValue placeholder="Elige una ubicación" />
          </SelectTrigger>
          <SelectContent>
            {ubicaciones.map((u) => (
              <SelectItem key={u.id} value={u.id.toString()}>
                {u.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="categoria">Categoría</Label>
        <Select
          value={datos.categoriaId?.toString() ?? ""}
          onValueChange={(v) => setDatos({ ...datos, categoriaId: Number(v) })}
        >
          <SelectTrigger id="categoria">
            <SelectValue placeholder="Sin categoría" />
          </SelectTrigger>
          <SelectContent>
            {categorias.map((c) => (
              <SelectItem key={c.id} value={c.id.toString()}>
                {c.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="imagenUrl">URL de la imagen</Label>
        <Input
          id="imagenUrl"
          type="url"
          value={datos.imagenUrl ?? ""}
          onChange={(e) => setDatos({ ...datos, imagenUrl: e.target.value })}
        />
      </div>
      <Button type="submit" disabled={guardando}>
        {editando ? "Guardar cambios" : "Crear evento"}
      </Button>
    </form>
  );
};

export default EventoForm;
