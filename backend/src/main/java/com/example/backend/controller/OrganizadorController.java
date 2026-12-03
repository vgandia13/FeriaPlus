package com.example.backend.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.DTO.EventoDTO;
import com.example.backend.service.EventoService;

import lombok.RequiredArgsConstructor;

// El acceso solo para ROLE_ORGANIZADOR lo controla SecurityConfig (/api/organizador/**)
@RestController
@RequestMapping("/api/organizador")
@RequiredArgsConstructor
public class OrganizadorController {

    private final EventoService eventoService;

    @GetMapping("/eventos")
    public ResponseEntity<List<EventoDTO>> misEventos(Authentication auth) {
        return ResponseEntity.ok(eventoService.listarDelOrganizador(auth.getName()));
    }
}