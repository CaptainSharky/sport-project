package com.example.smarttrainingservice.controller.impl;

import com.example.smarttrainingservice.dto.StrengthStartsExistsResponse;
import com.example.smarttrainingservice.service.StrengthStartService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/strength-starts")
public class StrengthStartController {

    private final StrengthStartService strengthStartService;

    @GetMapping("/exists")
    public StrengthStartsExistsResponse hasStrengthStarts(@RequestHeader("X-User-Id") UUID userId) {
        return new StrengthStartsExistsResponse(strengthStartService.hasStrengthStarts(userId));
    }
}
