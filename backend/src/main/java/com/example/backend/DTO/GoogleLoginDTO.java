package com.example.backend.DTO;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class GoogleLoginDTO {
    @NotBlank
    private String credential;
}
