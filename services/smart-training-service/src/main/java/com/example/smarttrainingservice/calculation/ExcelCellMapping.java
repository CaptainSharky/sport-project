package com.example.smarttrainingservice.calculation;

import lombok.AccessLevel;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@NoArgsConstructor(access = AccessLevel.PRIVATE)
public final class ExcelCellMapping {

    public static final String TRAINING_SHEET = "Программа тренировок ";

    public static final Map<String, List<Integer>> STRENGTH_START_ROWS =
            Map.ofEntries(
                    Map.entry("Жим штанги лёжа", List.of(111, 121)),
                    Map.entry("Подтягивания (собственный вес)", List.of(112, 130)),
                    Map.entry("Жим платформы ногами", List.of(113)),
                    Map.entry("Махи с гантелями в стороны", List.of(114)),
                    Map.entry("Ягодичный мост", List.of(119)),
                    Map.entry("Подъём штанги на бицепс", List.of(120)),
                    Map.entry("Разгибания рук на блоке", List.of(122)),
                    Map.entry("Приседания в колодец", List.of(127)),
                    Map.entry("Жим гантелей сидя", List.of(128)),
                    Map.entry("Тяга штанги в наклоне", List.of(129)),
                    Map.entry("Сгибания ног", List.of(131))
            );
}
