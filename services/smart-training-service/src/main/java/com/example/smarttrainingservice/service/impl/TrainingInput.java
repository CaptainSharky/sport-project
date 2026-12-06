package com.example.smarttrainingservice.service.impl;

import java.math.BigDecimal;

final class TrainingInput {

    private static final BigDecimal MAX_WEIGHT = new BigDecimal("999999.99");
    private static final BigDecimal MAX_ROUNDING_STEP = new BigDecimal("9999.99");

    private TrainingInput() {
    }

    static void validateWeight(BigDecimal weight, boolean optional) {
        if (weight == null) {
            if (!optional) {
                throw new IllegalArgumentException("Укажите вес");
            }
            return;
        }
        if (weight.signum() < 0 || weight.compareTo(MAX_WEIGHT) > 0 || weight.stripTrailingZeros().scale() > 2) {
            throw new IllegalArgumentException("Вес должен быть от 0 до 999999.99 с точностью до 0.01");
        }
    }

    static void validateRoundingStep(BigDecimal step) {
        if (step == null || step.signum() <= 0 || step.compareTo(MAX_ROUNDING_STEP) > 0
                || step.stripTrailingZeros().scale() > 2) {
            throw new IllegalArgumentException("Шаг округления должен быть от 0.01 до 9999.99");
        }
    }

    static void validateRpe(BigDecimal rpe) {
        if (rpe == null || rpe.compareTo(BigDecimal.valueOf(6)) < 0 || rpe.compareTo(BigDecimal.TEN) > 0
                || rpe.stripTrailingZeros().scale() > 1) {
            throw new IllegalArgumentException("RPE должен быть от 6 до 10 с точностью до 0.1");
        }
    }
}
