package com.example.backend.controller;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.DTO.GoogleLoginDTO;
import com.example.backend.DTO.LoginRequestDTO;
import com.example.backend.DTO.UsuarioRegistroDTO;
import com.example.backend.DTO.UsuarioResponseDTO;
import com.example.backend.security.JwtUtils;
import com.example.backend.service.UsuarioService;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final JwtUtils jwtUtils;
    private final UsuarioService usuarioService;
    private final AuthenticationManager authenticationManager;
    private final GoogleIdTokenVerifier googleIdTokenVerifier;

    @Value("${app.cookie.secure}")
    private boolean cookieSecure;

    // Misma respuesta en login con contraseña y con Google: nuestro JWT en la
    // cookie
    private ResponseEntity<Map<String, Object>> respuestaConSesion(UsuarioResponseDTO usuario) {
        String token = jwtUtils.generateToken(usuario.getId());
        // El token va solo en la cookie HttpOnly: si también fuera en el body, un XSS
        // lo leería
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE,
                        cookieToken(token, Duration.ofMillis(JwtUtils.JWT_EXPIRATION_MS)).toString())
                .body(Map.of("usuario", datosUsuario(usuario)));
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@Valid @RequestBody LoginRequestDTO loginRequest) {
        // Comprueba email y contraseña; si fallan lanza BadCredentialsException
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(loginRequest.getEmail(), loginRequest.getPassword()));

        UsuarioResponseDTO usuario = usuarioService.obtenerUsuarioPorEmail(loginRequest.getEmail());

        return respuestaConSesion(usuario);
    }

    @PostMapping("/google")
    public ResponseEntity<Map<String, Object>> loginGoogle(@Valid @RequestBody GoogleLoginDTO dto)
            throws GeneralSecurityException, IOException {
        GoogleIdToken idToken;
        try {
            // Comprueba firma (claves públicas de Google), aud, iss y exp; null si algo
            // falla
            idToken = googleIdTokenVerifier.verify(dto.getCredential());
        } catch (IllegalArgumentException e) { // no tiene formato de JWT
            idToken = null;
        }
        if (idToken == null || !Boolean.TRUE.equals(idToken.getPayload().getEmailVerified())) {
            throw new BadCredentialsException("Token de Google no válido");
        }
        GoogleIdToken.Payload datos = idToken.getPayload();
        return respuestaConSesion(
                usuarioService.obtenerOCrearUsuarioGoogle(datos.getEmail(), (String) datos.get("name")));
    }

    // Lo llama el frontend al arrancar: JS no puede leer la cookie HttpOnly para
    // saber si hay sesión
    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> me(@AuthenticationPrincipal UserDetails user, CsrfToken csrf) {
        csrf.getToken(); // el token CSRF es diferido: leerlo hace que Spring escriba la cookie
                         // XSRF-TOKEN
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        // El username de UserDetails es el email (UserDetailsServiceImpl)
        return ResponseEntity.ok(datosUsuario(usuarioService.obtenerUsuarioPorEmail(user.getUsername())));
    }

    // JS no puede borrar una cookie HttpOnly: la sobrescribe el backend con una
    // vacía que caduca ya
    @PostMapping("/logout")
    public ResponseEntity<Void> logout() {
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, cookieToken("", Duration.ZERO).toString())
                .build();
    }

    @PostMapping("/register")
    public ResponseEntity<UsuarioResponseDTO> register(@Valid @RequestBody UsuarioRegistroDTO registroDTO) {
        UsuarioResponseDTO nuevoUsuario = usuarioService.registrarUsuario(registroDTO);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoUsuario);
    }

    // Mismo nombre y Path en login y logout: si cambiaran, el navegador las
    // trataría como cookies distintas
    private ResponseCookie cookieToken(String valor, Duration duracion) {
        return ResponseCookie.from("token", valor)
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite("Lax")
                .path("/")
                .maxAge(duracion)
                .build();
    }

    private Map<String, Object> datosUsuario(UsuarioResponseDTO usuario) {
        Map<String, Object> datos = new HashMap<>();
        datos.put("name", usuario.getNombre());
        datos.put("email", usuario.getEmail());
        datos.put("rol", usuario.getRol().name());
        return datos;
    }
}