package com.example.backend.service;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import com.example.backend.DTO.UbicacionDTO;
import com.example.backend.mapper.UbicacionMapper;
import com.example.backend.repository.UbicacionRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class UbicacionService {

    private final UbicacionRepository ubicacionRepository;
    private final UbicacionMapper ubicacionMapper;

    public List<UbicacionDTO> listarTodas() {
        return ubicacionRepository.findAll(Sort.by("nombre")).stream()
                .map(ubicacionMapper::ubicacionToUbicacionDTO)
                .toList();
    }
}