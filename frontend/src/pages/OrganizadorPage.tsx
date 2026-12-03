import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { EventoService } from "@/services/eventoService";
import { EventoDTO } from "@/types/EventoDTO";
import { formatDate } from "@/lib/fechas";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import EventoForm from "./EventoForm";

const OrganizadorPage = () => {
  const [eventos, setEventos] = useState<EventoDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [eventoEditado, setEventoEditado] = useState<EventoDTO>(); // undefined = nuevo

  // Con .then y no async/await: así la regla react-hooks/set-state-in-effect
  // ve que el setState ocurre en un callback y no de forma síncrona en el efecto
  const cargarEventos = () =>
    EventoService.misEventos()
      .then(setEventos)
      .catch((error) => {
        console.error(error);
        toast.error("No se pudieron cargar tus eventos.");
      })
      .finally(() => setLoading(false));

  useEffect(() => {
    void cargarEventos();
  }, []);

  const abrirFormulario = (evento?: EventoDTO) => {
    setEventoEditado(evento);
    setDialogoAbierto(true);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Mis eventos</h1>
          <p className="text-muted-foreground">
            Crea y edita los eventos que organizas.
          </p>
        </div>
        <Button onClick={() => abrirFormulario()}>Nuevo evento</Button>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Ubicación</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={4}>
                  <Skeleton className="h-4 w-full" />
                </TableCell>
              </TableRow>
            ) : eventos.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="text-center text-muted-foreground py-12"
                >
                  Aún no has creado eventos.
                </TableCell>
              </TableRow>
            ) : (
              eventos.map((evento) => (
                <TableRow key={evento.id}>
                  <TableCell className="font-medium">{evento.nombre}</TableCell>
                  <TableCell>{formatDate(evento.fecha)}</TableCell>
                  <TableCell>{evento.ubicacion?.nombre}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" asChild>
                      <Link to={`/events/${evento.id}`}>Ver</Link>
                    </Button>
                    <Button
                      variant="outline"
                      className="ml-2"
                      onClick={() => abrirFormulario(evento)}
                    >
                      Editar
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={dialogoAbierto} onOpenChange={setDialogoAbierto}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {eventoEditado ? "Editar evento" : "Nuevo evento"}
            </DialogTitle>
            <DialogDescription>
              Nombre, fecha y ubicación son obligatorios.
            </DialogDescription>
          </DialogHeader>
          <EventoForm
            evento={eventoEditado}
            onSuccess={() => {
              setDialogoAbierto(false);
              void cargarEventos();
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default OrganizadorPage;
