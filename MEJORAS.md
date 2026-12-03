# Mejoras recomendadas — Feria+

> Recomendaciones que **no son fallos**: la aplicación funciona, pero conviene hacerlas (deuda técnica, dependencias, documentación, tests y funcionalidades nuevas).
> Los fallos están en `ERRORES.md`. La numeración es común a los dos archivos y se conserva porque los puntos se citan entre sí.
> Ruta backend abreviada: `B/` = `backend/src/main/java/com/example/backend/`

## Cómo leer este archivo

- Cada apartado indica la **rama** donde conviene hacerlo, normalmente junto con los fallos de esa misma rama en `ERRORES.md`.
- Cada punto tiene **Problema** y **Solución**. Si hay varias opciones, la **A** es la recomendada.

| Apartado | Rama | Puntos |
|---|---|---|
| Tests y CI | rama nueva (`test/unitarios` cerró 4.15 y 4.14) | 2 |
| Limpieza y dependencias | rama nueva (`chore/limpieza-backend` y `refactor/mapstruct` cerraron el resto) | 2 |
| Login con Google (guía, requiere 5.20) | `feature/google-login` | 1 |
| Opcionales para el TFG | sin rama | 6 |

---

## 🧪 Tests y CI (en este orden)

- [ ] **5.7 Tests con Testcontainers + `@ServiceConnection`** (Boot 3.1) y **`RestTestClient`** (Spring 7) — tests contra un MySQL real en contenedor (ver 4.1). Al hacerlo, quitar `h2` y `application-test.properties`.

- [ ] **5.18 Tests end-to-end con Playwright** — flujos completos en un navegador real contra backend + frontend (login correcto/incorrecto, registro, acceso a `/admin` según el rol). Playwright mejor que Cypress: multi-navegador, paralelo sin pagar y `npx playwright codegen` para grabar tests. Hacer después de 4.1 y 4.14.

---

## 5️⃣ Limpieza y dependencias

> `chore/limpieza-backend` cerró la limpieza pequeña y `refactor/mapstruct` cerró 5.25 y `perf/n-mas-1-eventos` cerró 5.26 (listar eventos: de 26 consultas a 2) y `feature/problem-detail` cerró 5.5 (errores en formato RFC 9457). Quedan 5.17 (esperar a TS 7) y 5.8.

- [ ] **5.17 🟢 TypeScript 7 pendiente**
  - **Problema:** (2026-11-12) menores al día; `@types/node` 26, `eslint` 10 y `concurrently` 10 actualizados; `react-day-picker` se quitó junto con `ui/calendar.tsx`, que no se usaba (la 10 rompía ese componente). Solo queda **`typescript` 6 → 7**: `typescript-eslint` 8.72 exige TS < 6.1 y con la 7 el lint falla ("typescript-eslint does not support TS 7.0").
  - **Solución:**
    - **A)** Esperar a que `typescript-eslint` soporte TS 7 (issue typescript-eslint#10940) y entonces `npm i -D typescript@7` + lint, tests y build.

- [ ] **5.8 🟢 Null-safety con JSpecify** (Spring 7)
  - **Problema:** nada avisa de NPE como las de 2.3 (`getRol().name()`) y 2.8 (`fecha` null) antes de ejecutar.
  - **Solución:**
    - **A)** `@NullMarked` en `package-info.java` de cada paquete y `@Nullable` donde proceda.

---

## 8️⃣ Rama `feature/google-login` — guía para hacerlo tú (después de 5.20)

- [ ] **5.21 "Iniciar sesión con Google"** (Google Identity Services + verificación del ID token en el backend)
  - **Problema:** solo hay login con email y contraseña, y el registro no verifica que el email sea de quien lo escribe.
  - **Solución:**
    - **A)** El front muestra el botón de Google (`@react-oauth/google`) y obtiene un **ID token**: un JWT firmado por Google con `sub`, `email`, `email_verified`, `name`, `aud` (tu Client ID), `iss` y `exp`. Lo envía al backend, que lo verifica con `GoogleIdTokenVerifier`, busca o crea el usuario y responde con **nuestro** JWT en la cookie de 5.20. Sin `oauth2Login` ni sesiones de Spring.
    - **B)** `oauth2Login()` de Spring: flujo con redirecciones en el servidor, `client secret` y sesión HTTP (`JSESSIONID`). Choca con `STATELESS` y con tener un único mecanismo (nuestro JWT). Descartada.

### Qué se gana y qué se pierde

| Se gana | Se pierde / riesgos |
|---|---|
| El usuario no crea ni recuerda otra contraseña. | Dependes de Google: proyecto en Google Cloud, Client ID, pantalla de consentimiento y orígenes autorizados. |
| Google ha verificado el email (`email_verified`), cosa que tu registro no hace. | Hay que decidir qué pasa si el email ya existe (vinculación de cuentas, ver paso 6). |
| Reutilizas todo 5.20: cookie, `/me`, logout y CSRF. | Cargas un script de `accounts.google.com` en tu página (a tener en cuenta si añades CSP). |
| | El usuario de Google no conoce su contraseña y no puede cambiarla desde el perfil (`UsuarioService.java:137` exige la actual). |

### Flujo

```text
LoginPage <GoogleLogin> ── popup de accounts.google.com ── el usuario elige cuenta
          ◄── credential = ID token (JWT firmado por Google, aud = tu Client ID, caduca en ~1 h)
POST /api/auth/google {credential}   + Cookie XSRF-TOKEN + X-XSRF-TOKEN   (CSRF de 5.20)
   AuthController
     → GoogleIdTokenVerifier.verify(): firma (claves públicas de Google, cacheadas), aud, iss, exp
     → ¿email_verified?  no → 401
     → UsuarioService: buscar por email | crear ROLE_VISITANTE con contraseña aleatoria
     → JwtUtils.generateToken(...) → Set-Cookie: token=... (igual que el login normal)
   ◄── 200 {usuario}
A partir de aquí, igual que con contraseña: /me, logout, CSRF.
```

El token de Google se usa **una vez** para saber quién es el usuario. No se guarda ni se usa como sesión.

### Pasos

**1. Client ID en Google Cloud Console**
- **Qué:** crear un proyecto y configurar la *pantalla de consentimiento de OAuth* (tipo externo, modo *Testing*, añade tus cuentas como *test users*). Después, *Credentials > Create credentials > OAuth client ID > Web application*. En **Authorized JavaScript origins** pon `http://localhost`, `http://localhost:5173` y `http://localhost:8081` (y el dominio de producción). Google pide `http://localhost` además de las variantes con puerto. No hace falta *redirect URI*, porque el flujo de popup no redirige.
- **Por qué:** Google solo entrega ID tokens a orígenes registrados para ese Client ID. El **Client ID es público**: acaba en el bundle de JS igualmente. El *client secret* no se usa en este flujo (la verificación usa las claves públicas de Google), así que no lo pongas en ningún sitio.
- **Si no:** `Error 400: origin_mismatch` o `[GSI_LOGGER]: The given origin is not allowed for the given client ID` en la consola. Los cambios de orígenes pueden tardar unos minutos en aplicarse. `127.0.0.1` y `localhost` son orígenes distintos.
- **Comprobar:** tienes un `xxxx.apps.googleusercontent.com`.

**2. Configuración en los dos lados** — `frontend/.env`, `frontend/src/vite-env.d.ts`, `application.properties`, `frontend/Dockerfile`, `docker-compose.yml`
- **Qué:**
  - Front: `VITE_GOOGLE_CLIENT_ID=...` en `frontend/.env`, y su tipo en `vite-env.d.ts` (`interface ImportMetaEnv { readonly VITE_GOOGLE_CLIENT_ID: string }`).
  - Back: `google.client-id=${GOOGLE_CLIENT_ID}` en `application.properties` y la variable en el servicio `backend` de `docker-compose.yml`.
  - Los dos con el **mismo** valor.
- **Por qué el backend lo necesita:** es la *audiencia* esperada. Sin comprobar `aud`, el backend aceptaría ID tokens emitidos para **otra** app. Cualquier web con "Login con Google" podría reutilizar los tokens de sus usuarios para entrar como ellos en Feria+ (sustitución de token).
- **`VITE_` en Docker:** Vite sustituye `import.meta.env.VITE_*` **al compilar** (`RUN npm run build`, `frontend/Dockerfile:7`), no al arrancar el contenedor. Hoy funciona por casualidad: no hay `.dockerignore` y `COPY . .` copia `frontend/.env`. Si haces 3.8 y excluyes `.env`, o la variable no está en ese archivo, el bundle tendrá `undefined`, y `environment:` en `docker-compose.yml` no sirve (es tiempo de ejecución de nginx). Solución: `ARG VITE_GOOGLE_CLIENT_ID` + `ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID` antes del `RUN npm run build`, y `build: { context: ./frontend, args: { VITE_GOOGLE_CLIENT_ID: ... } }` en compose. Lo mismo vale para `VITE_API_URL`.
- **Ojo:** `frontend/.env` está versionado en Git. El Client ID puede ir ahí; un *secret* nunca.
- **Comprobar:** tras `npm run build`, `Select-String -Path dist\assets\*.js -Pattern "apps.googleusercontent.com"` encuentra el ID. En dev, reinicia `npm run dev` después de editar `.env`.

**3. Dependencia** — `backend/pom.xml`
- **Qué:** añadir `com.google.api-client:google-api-client`. Spring Boot no gestiona su versión: pon la última estable de Maven Central. No te doy un número para no inventarlo; búscalo en central.sonatype.com o con `.\mvnw versions:display-dependency-updates`. Trae como transitivas `google-http-client` (`NetHttpTransport`) y `google-http-client-gson` (`GsonFactory`); compruébalo con `.\mvnw dependency:tree "-Dincludes=com.google.http-client"`. Si `GsonFactory` no aparece, añade `google-http-client-gson`.
- **Por qué esta librería y no jjwt a mano:** descarga y cachea las claves públicas de Google, que cambian periódicamente, y comprueba firma, `iss`, `aud` y `exp`. Hecho a mano es fácil olvidar una de esas comprobaciones.
- **Comprobar:** `.\mvnw -q compile`.

**4. Bean del verificador** — p. ej. `B/security/GoogleConfig.java` (o un `@Bean` en `SecurityConfig`)
- **Qué:**
  ```java
  @Bean
  GoogleIdTokenVerifier googleVerifier(@Value("${google.client-id}") String clientId) {
      return new GoogleIdTokenVerifier.Builder(new NetHttpTransport(), GsonFactory.getDefaultInstance())
              .setAudience(List.of(clientId)).build();
  }
  ```
- **Por qué un bean (una sola instancia):** el verificador cachea las claves de Google. Si creas uno por petición, las descarga cada vez. El emisor (`accounts.google.com` / `https://accounts.google.com`) ya lo comprueba por defecto.
- **Si no pones `setAudience`:** vuelves al problema del paso 2.

**5. DTO** — `B/DTO/GoogleLoginDTO.java`
- **Qué:** un campo `@NotBlank String credential`, con Lombok como `LoginRequestDTO`.
- **Por qué:** con `@Valid`, un body vacío da 400 a través del handler existente (2.19), en vez de un `NullPointerException`.

**6. Buscar o crear el usuario** — `B/service/UsuarioService.java`
- **Qué:** un método `@Transactional` del tipo `obtenerOCrearUsuarioGoogle(email, nombre)`:
  ```java
  Usuario u = usuarioRepository.findByEmail(email).orElseGet(() -> {
      Usuario n = new Usuario();
      // nombre, email, rol = Rol.ROLE_VISITANTE (fijo, nunca del cliente)
      n.setPassword(passwordEncoder.encode(UUID.randomUUID().toString()));
      return usuarioRepository.save(n);
  });
  ```
- **Por qué la contraseña aleatoria encriptada:** `password` es `@NotBlank` (`Usuario.java:37`) y Hibernate Validator la valida al persistir (`ConstraintViolationException` si va vacía). Como es aleatoria y nadie la conoce, nadie puede entrar en esa cuenta con contraseña. Una contraseña fija ("google") sería una puerta trasera, y una sin encriptar no casaría nunca con BCrypt.
- **Por qué `ROLE_VISITANTE` fijo:** si aceptaras el rol desde la petición, cualquiera podría pedir un rol distinto (lo que ya se evita en `mapToEntity`, `UsuarioService.java:199-203`).
- **`nombre` también es `@NotBlank`** y el claim `name` puede venir vacío: usa como alternativa la parte del email antes de la `@`.
- **Si ya existe una cuenta con ese email:**
  - Con el código de arriba, Google **entra en la cuenta existente**: conserva su rol (incluido `ROLE_ADMIN`, como `admin@gmail.com` de `DataSeeder.java:50`) y su contraseña sigue funcionando. Es una vinculación automática por email.
  - Riesgo, *pre-account hijacking*: tu registro no verifica emails. Un atacante puede registrar `victima@gmail.com` con su propia contraseña antes que la víctima; cuando ella entre con Google, usará una cuenta de la que el atacante también conoce la contraseña.
  - Otro caso: si el usuario cambia su email en el perfil (`PUT /perfil/me`), su próximo login con Google crea una cuenta **nueva**.
  - **A)** (proyecto académico) Vincular por email solo si `email_verified` es `true`, y dejar el riesgo documentado.
  - **B)** (robusta) Columna `googleSub` (única, nullable) en `Usuario`. Se busca primero por `sub`, que Google no cambia nunca, al contrario que el email. Si no hay coincidencia y existe una cuenta con ese email sin `googleSub`, se responde 409 ("ya existe una cuenta con ese email, inicia sesión con contraseña") y la vinculación se ofrece desde el perfil con la sesión iniciada. Con `ddl-auto=update` (3.3), Hibernate añade la columna solo.
  - Carrera: dos primeros logins simultáneos chocan con `unique` en `email`. `DataIntegrityViolationException` ya da 409 (`GlobalExceptionHandler.java:125`); es aceptable.
- **Comprobar:** tests de Mockito como los de `UsuarioServiceTest`: si el email existe, no se llama a `save`; si no existe, se guarda con `ROLE_VISITANTE` y una contraseña no vacía.

**7. `POST /api/auth/google`** — `B/controller/AuthController.java`
- **Qué:**
  ```java
  GoogleIdToken idToken = googleVerifier.verify(dto.getCredential());   // null si firma/aud/exp no valen
  if (idToken == null || !Boolean.TRUE.equals(idToken.getPayload().getEmailVerified()))
      throw new BadCredentialsException("Token de Google no válido");
  ```
  Luego `usuarioService.obtenerOCrearUsuarioGoogle(...)`. `jwtUtils.generateToken` pide un `Authentication` y aquí no hay `AuthenticationManager`: créalo con `userDetailsService.loadUserById(id)` y `new UsernamePasswordAuthenticationToken(ud, null, ud.getAuthorities())`, que es el mismo patrón que `JwtAuthenticationFilter.java:52-57`. Saca a un método privado lo que comparte con `login` (cookie + mapa `usuario`), para que las dos respuestas sean idénticas.
- **Por qué `BadCredentialsException`:** es una `AuthenticationException` y tu handler ya responde 401 (2.1).
- **Errores de red:** `verify` lanza `IOException` si no puede descargar las claves (contenedor sin internet). Hoy acabaría en el 500 genérico "Error interno". Mira los logs.
- **Por qué devolver nuestro JWT y no el de Google:** el de Google caduca en una hora, su `aud` es el Client ID, tu filtro solo valida tokens firmados con tu clave, y el rol vive en tu base de datos.
- **CSRF:** es un `POST`, así que va protegido por 5.20. No lo excluyas, por el *login CSRF*.
- **Comprobar sin front:** `curl.exe -c c.txt -b c.txt http://localhost:8080/api/auth/me` para obtener la cookie `XSRF-TOKEN`, y después el `POST` con `-b c.txt -H "X-XSRF-TOKEN: <valor>"` y `{"credential":"abc"}` → 401.

**8. Proveedor en el front** — `frontend/package.json`, `frontend/src/main.tsx`
- **Qué:** `cd frontend; npm i @react-oauth/google` y envolver `<App />` con `<GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>`.
- **Por qué:** el proveedor carga una sola vez el script de GIS (`https://accounts.google.com/gsi/client`) y comparte el Client ID con los botones.
- **Comprobar:** Network > `gsi/client` con 200 y sin errores `[GSI_LOGGER]` en la consola.

**9. Botón y servicio** — `frontend/src/services/authService.ts`, `frontend/src/pages/LoginPage.tsx`
- **Qué:** `AuthService.loginGoogle(credential)` hace `POST /auth/google` y devuelve el `usuario`. En `LoginPage`, debajo del formulario: `<GoogleLogin onSuccess={(r) => ...r.credential...} onError={...} locale="es" />`. Saca a una función lo que hoy hace `handleLogin` tras el login (`LoginPage.tsx:35-41`: `setUsuario`, `setIsLogged`, `toast`, `navigate`) para no duplicarlo.
- **Por qué `GoogleLogin` y no `useGoogleLogin`:** `GoogleLogin` devuelve `credential`, el **ID token**, que es lo que comprueba `GoogleIdTokenVerifier`. `useGoogleLogin` usa el flujo OAuth2 de *access token* o *code*, pensado para llamar a APIs de Google, no para identificar al usuario ante tu backend.
- **Comprobar:**
  - Network > `POST /api/auth/google`: el *payload* es `{credential: "eyJ..."}` y la respuesta, 200 con `Set-Cookie: token=...`.
  - Para ver qué trae el token de Google sin pegarlo en webs externas, en la consola: `JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))`. `aud` es tu Client ID y `email_verified` es `true`.
  - En la base de datos: `docker compose exec mysql mysql -uroot -prootpassword mydatabase -e "select id,email,rol,left(password,7) from usuarios"` muestra una fila nueva con `ROLE_VISITANTE` y la contraseña empezando por `$2a$`.
  - Entra con una cuenta de Google cuyo email ya exista: mismo `id` y mismo rol.

### Errores típicos

| Síntoma | Causa probable | Cómo detectarlo |
|---|---|---|
| `origin_mismatch` / `The given origin is not allowed` | Falta el origen exacto (con puerto, y `http://localhost` sin puerto) en la consola de Google | Console `[GSI_LOGGER]`; usar `localhost`, no `127.0.0.1` |
| El botón no aparece o sale `Missing required parameter: client_id` | `VITE_GOOGLE_CLIENT_ID` es `undefined`: no reiniciaste `npm run dev`, o en Docker no llegó al build (paso 2) | `Select-String` en `dist\assets\*.js` |
| `Access blocked` / `access_denied` al elegir cuenta | Pantalla de consentimiento en *Testing* y la cuenta no es *test user* | Mensaje en el popup |
| 401 en `/api/auth/google` con un login real | `google.client-id` distinto o vacío en el backend (falla `aud`), reloj del servidor desfasado (`exp`/`iat`) o `email_verified = false` | Decodificar el token en la consola y comparar `aud`; logs del backend |
| 403 en `/api/auth/google` | CSRF: no se llamó a `/me` antes o falta `withXSRFToken` | Igual que en 5.20 |
| 500 "Error interno" | `IOException` descargando las claves, o `nombre` vacío (`ConstraintViolationException`) | `docker compose logs backend` |
| El popup se cierra y no pasa nada; error de `Cross-Origin-Opener-Policy` | Una cabecera COOP `same-origin` en nginx bloquea la comunicación con el popup | Console; usa `same-origin-allow-popups` si añades COOP |
| Falla solo en un navegador | Bloqueador de anuncios sobre `accounts.google.com` o restricciones de cookies de terceros/FedCM | Console `[GSI_LOGGER]`; probar en una ventana sin extensiones |

### Preguntas de repaso

1. ¿Qué diferencia hay entre un **ID token** y un **access token** de OAuth2? ¿Cuál necesitas para autenticar al usuario en tu backend y por qué?
2. ¿Qué comprueba `GoogleIdTokenVerifier` y qué pasaría si no comprobaras `aud`?
3. ¿Por qué el Client ID puede ser público y el *client secret* no? ¿Por qué este flujo no necesita el secret?
4. ¿Por qué no usar directamente el ID token de Google como sesión en lugar de emitir tu propio JWT?
5. ¿Por qué descartar `oauth2Login()` en esta arquitectura? ¿Cuándo sería la mejor opción?
6. Si ya existe una cuenta con ese email, ¿la vincularías automáticamente? Explica el *pre-account hijacking*.
7. ¿Por qué identificar al usuario de Google por `sub` es más robusto que por `email`?
8. ¿Por qué se crea la contraseña aleatoria y encriptada en vez de dejarla vacía o fija?
9. ¿Por qué las variables `VITE_` no se pueden cambiar con `environment:` en Docker y cómo se pasan al build?
10. Spring Security trae `NimbusJwtDecoder` (resource server). ¿Podrías verificar el ID token con él en lugar de `GoogleIdTokenVerifier`? ¿Qué tendrías que configurar a mano?

---

## ➕ Opcionales para ampliar el TFG (sin rama)

- [ ] **5.6 Soporte de Docker Compose en desarrollo** (Boot 3.1) — alternativa a la solución de 3.1 (resuelto con `localhost:3307` + `SPRING_DATASOURCE_URL` en Docker): Spring arrancaría el MySQL del compose solo, pero añade la dependencia `spring-boot-docker-compose`.
- [ ] **5.9 Versionado de API nativo** (Spring 7) — útil si se cambia el contrato (p. ej. al quitar `organizadorId` en 1.4).
- [ ] **5.13 DTOs como `record`** (Java 16+) — los de solo lectura (`UsuarioResponseDTO`, `DashboardDTO`, `LoginRequestDTO`).
- [ ] **5.11 Hilos virtuales** (Boot 3.2, Java 21) — `spring.threads.virtual.enabled=true`.
- [ ] **5.12 Logs estructurados en JSON** (Boot 3.4) — `logging.structured.format.console=ecs`.
- [ ] **5.10 MFA / segundo factor** (Security 7) — `@EnableMultiFactorAuthentication` para `ROLE_ADMIN`.
