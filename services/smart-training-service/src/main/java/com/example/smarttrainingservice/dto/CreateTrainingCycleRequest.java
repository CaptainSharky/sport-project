package com.example.smarttrainingservice.dto;

import java.util.List;

public record CreateTrainingCycleRequest(
        List<StrengthStartRequest> strengthStartRequests
) {
}
