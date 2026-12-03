package com.example.backend.exception;

import java.time.format.DateTimeParseException;
import java.util.HashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.core.PropertyReferenceException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

// Todas las respuestas de error siguen el RFC 9457 (ProblemDetail):
// {type, title, status, detail, instance}. Spring rellena title e instance.
@ControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private static ResponseEntity<ProblemDetail> problema(HttpStatus status, String detalle) {
        return ResponseEntity.status(status).body(ProblemDetail.forStatusAndDetail(status, detalle));
    }

    // --- 404: recurso no encontrado ---

    @ExceptionHandler({ UsuarioNoEncontradoException.class, EventoNoEncontradoException.class,
            CategoriaNoEncontradaException.class, UbicacionNoEncontradaException.class })
    public ResponseEntity<ProblemDetail> handleNoEncontrado(RuntimeException ex) {
        return problema(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    // --- 409: conflicto con datos existentes ---

    @ExceptionHandler({ EmailRegistradoException.class, UsuarioConDatosException.class })
    public ResponseEntity<ProblemDetail> handleConflicto(RuntimeException ex) {
        return problema(HttpStatus.CONFLICT, ex.getMessage());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ProblemDetail> handleDataIntegrityViolationException(DataIntegrityViolationException ex) {
        return problema(HttpStatus.CONFLICT, "Conflicto con datos existentes");
    }

    // --- 400: petición incorrecta ---

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ProblemDetail> handleValidationExceptions(MethodArgumentNotValidException ex) {
        Map<String, String> errors = new HashMap<>();
        ex.getBindingResult().getAllErrors().forEach(error -> {
            String clave = error instanceof FieldError fe ? fe.getField() : error.getObjectName();
            errors.put(clave, error.getDefaultMessage());
        });
        ProblemDetail problema = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Datos no válidos");
        problema.setProperty("errors", errors); // campo extra permitido por el RFC: mensaje de cada campo
        return ResponseEntity.badRequest().body(problema);
    }

    @ExceptionHandler(BusquedaInvalidaException.class)
    public ResponseEntity<ProblemDetail> handleBusquedaInvalidaException(BusquedaInvalidaException ex) {
        return problema(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ProblemDetail> handleHttpMessageNotReadableException(HttpMessageNotReadableException ex) {
        return problema(HttpStatus.BAD_REQUEST, "Cuerpo de la petición inválido");
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ProblemDetail> handleMethodArgumentTypeMismatchException(
            MethodArgumentTypeMismatchException ex) {
        return problema(HttpStatus.BAD_REQUEST, "Parámetro inválido");
    }

    @ExceptionHandler(DateTimeParseException.class)
    public ResponseEntity<ProblemDetail> handleDateTimeParseException(DateTimeParseException ex) {
        return problema(HttpStatus.BAD_REQUEST, "Fecha inválida");
    }

    @ExceptionHandler({ PropertyReferenceException.class, OrdenInvalidoException.class })
    public ResponseEntity<ProblemDetail> handleOrdenInvalido(RuntimeException ex) {
        return problema(HttpStatus.BAD_REQUEST, "Campo de ordenación inválido");
    }

    // --- 401 / 403: autenticación y permisos ---

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ProblemDetail> handleAuthenticationException(AuthenticationException ex) {
        return problema(HttpStatus.UNAUTHORIZED, "Credenciales incorrectas.");
    }

    @ExceptionHandler(AccesoDenegadoException.class)
    public ResponseEntity<ProblemDetail> handleAccesoDenegadoException(AccesoDenegadoException ex) {
        return problema(HttpStatus.FORBIDDEN, ex.getMessage());
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ProblemDetail> handleAccessDeniedException(AccessDeniedException ex) {
        return problema(HttpStatus.FORBIDDEN, "No tienes permiso para realizar esta acción.");
    }

    // --- 500: cualquier otro error (sin detalles internos hacia fuera) ---

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<ProblemDetail> handleRuntimeException(RuntimeException ex) {
        log.error("Error no controlado", ex);
        return problema(HttpStatus.INTERNAL_SERVER_ERROR, "Error interno");
    }
}