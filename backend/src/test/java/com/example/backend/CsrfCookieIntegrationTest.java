package com.example.backend;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import jakarta.servlet.http.Cookie;

// Flujo CSRF real del navegador, sin el atajo .with(csrf()) de Spring Security Test.
// Contexto propio (BEFORE_CLASS): .with(csrf()) en otras clases sustituye el repositorio
// de tokens del filtro CSRF en el contexto compartido y la cookie XSRF-TOKEN dejaría de escribirse.
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_CLASS)
class CsrfCookieIntegrationTest {

    @Autowired
    MockMvc mockMvc;

    @Test
    void meCreaLaCookieCsrfYConEllaElLoginFunciona() throws Exception {
        // 1. Al arrancar, el front llama a /me: sin sesión da 401 pero deja la cookie
        // XSRF-TOKEN legible por JS
        Cookie xsrf = mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(cookie().httpOnly("XSRF-TOKEN", false))
                .andReturn().getResponse().getCookie("XSRF-TOKEN");

        String login = "{\"email\":\"carlos@gmail.com\",\"password\":\"12345678\"}";

        // 2. Con la cookie pero sin copiarla en la cabecera (lo que haría otra web):
        // 403
        mockMvc.perform(post("/api/auth/login").cookie(xsrf)
                .contentType(MediaType.APPLICATION_JSON).content(login))
                .andExpect(status().isForbidden());

        // 3. Cookie + cabecera X-XSRF-TOKEN con el mismo valor (lo que hace axios): 200
        // y cookie token
        mockMvc.perform(post("/api/auth/login").cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue())
                .contentType(MediaType.APPLICATION_JSON).content(login))
                .andExpect(status().isOk())
                .andExpect(cookie().httpOnly("token", true));
    }
}