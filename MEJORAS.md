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

## ➕ Opcionales para ampliar el TFG (sin rama)

- [ ] **5.6 Soporte de Docker Compose en desarrollo** (Boot 3.1) — alternativa a la solución de 3.1 (resuelto con `localhost:3307` + `SPRING_DATASOURCE_URL` en Docker): Spring arrancaría el MySQL del compose solo, pero añade la dependencia `spring-boot-docker-compose`.
- [ ] **5.9 Versionado de API nativo** (Spring 7) — útil si se cambia el contrato (p. ej. al quitar `organizadorId` en 1.4).
- [ ] **5.13 DTOs como `record`** (Java 16+) — los de solo lectura (`UsuarioResponseDTO`, `DashboardDTO`, `LoginRequestDTO`).
- [ ] **5.11 Hilos virtuales** (Boot 3.2, Java 21) — `spring.threads.virtual.enabled=true`.
- [ ] **5.12 Logs estructurados en JSON** (Boot 3.4) — `logging.structured.format.console=ecs`.
- [ ] **5.10 MFA / segundo factor** (Security 7) — `@EnableMultiFactorAuthentication` para `ROLE_ADMIN`.
