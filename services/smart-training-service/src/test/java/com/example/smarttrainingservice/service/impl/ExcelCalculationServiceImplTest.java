package com.example.smarttrainingservice.service.impl;

import com.example.smarttrainingservice.entity.Exercise;
import com.example.smarttrainingservice.entity.RoundingSetting;
import com.example.smarttrainingservice.entity.StrengthStart;
import com.example.smarttrainingservice.entity.util.CalculatedProgram;
import com.example.smarttrainingservice.entity.util.WorkoutExerciseKey;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.catchThrowable;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ExcelCalculationServiceImplTest {

    private final ExcelCalculationServiceImpl service =
            new ExcelCalculationServiceImpl();

    private static final String[] NAMES = {
            "Жим штанги лёжа",
            "Подтягивания (собственный вес)",
            "Жим платформы ногами",
            "Махи с гантелями в стороны",
            "Ягодичный мост",
            "Подъём штанги на бицепс",
            "Разгибания рук на блоке",
            "Приседания в колодец",
            "Жим гантелей сидя",
            "Тяга штанги в наклоне",
            "Сгибания ног"
    };

    private static final String[] WEIGHTS = {
            "80", "10", "150", "12", "100", "30",
            "35", "90", "24", "70", "45"
    };

    private static final int[] REPS = {
            6, 8, 10, 10, 8, 8, 10, 8, 8, 10, 10
    };

    // calculateProgram должен формировать 27 тренировок и 117 упражнений, если стартовые показатели корректны.
    @Test
    void calculateProgram_shouldGenerate27WorkoutsAnd117Exercises_whenStartingValuesAreValid() {
        // given
        Map<WorkoutExerciseKey, BigDecimal> rpes = Map.of();

        // when
        CalculatedProgram program = calculate(rpes);

        // then
        assertEquals(27, program.workouts().size());

        int totalExercises = 0;
        for (int week = 1; week <= 9; week++) {
            for (int day = 1; day <= 3; day++) {
                CalculatedProgram.WorkoutData workout =
                        program.workouts().get((week - 1) * 3 + day - 1);

                assertEquals(week, workout.weekNumber());
                assertEquals(day, workout.dayNumber());
                assertEquals(day == 3 ? 5 : 4, workout.exercises().size());
                totalExercises += workout.exercises().size();
            }
        }

        assertEquals(117, totalExercises);
    }

    // calculateProgram должен использовать уникальные позиции и последовательные номера подходов, если стартовые показатели корректны.
    @Test
    void calculateProgram_shouldUseUniquePositionsAndSequentialSetNumbers_whenStartingValuesAreValid() {
        // given
        Map<WorkoutExerciseKey, BigDecimal> rpes = Map.of();

        // when
        CalculatedProgram program = calculate(rpes);

        // then
        for (CalculatedProgram.WorkoutData workout : program.workouts()) {
            Set<Integer> positions = new HashSet<>();

            for (CalculatedProgram.ExerciseData exercise : workout.exercises()) {
                assertNotNull(exercise.exerciseName());
                assertFalse(exercise.exerciseName().isBlank());
                assertTrue(exercise.position() >= 1 && exercise.position() <= 5);
                assertTrue(positions.add(exercise.position()),
                        "Повторная позиция в тренировке: " + exercise.position());
                assertFalse(exercise.sets().isEmpty());

                int expectedSetNumber = 1;
                int previousBlock = 1;
                for (CalculatedProgram.SetData set : exercise.sets()) {
                    assertEquals(expectedSetNumber++, set.setNumber());
                    assertTrue(set.blockNumber() == 1 || set.blockNumber() == 2);
                    assertTrue(set.blockNumber() >= previousBlock,
                            "Подходы второго блока не должны идти перед первым");
                    previousBlock = set.blockNumber();
                }
            }
        }
    }

    // calculateProgram должен давать те же значения для первой тренировки, что и Excel, если RPE отсутствует.
    @Test
    void calculateProgram_shouldMatchExcelValuesForFirstWorkout_whenRpeIsAbsent() {
        // given
        Map<WorkoutExerciseKey, BigDecimal> rpes = Map.of();

        // when
        CalculatedProgram program = calculate(rpes);
        CalculatedProgram.ExerciseData bench = exercise(program, 1, 1, 1);

        // then
        assertEquals("Жим штанги лёжа", bench.exerciseName());
        assertEquals(4, bench.sets().size());
        assertEquals(1, bench.sets().get(0).blockNumber());
        assertEquals(2, bench.sets().get(1).blockNumber());
        assertWeight("80", bench.sets().get(0)); // C154: 80 кг × 6
        assertEquals(3, bench.sets().get(0).repetitions().intValue()); // E154
        assertEquals(6, bench.sets().get(1).repetitions().intValue()); // I154

        for (CalculatedProgram.SetData set : bench.sets()) {
            if (set.blockNumber() == 2) {
                assertNull(set.weight(),
                        "До ввода RPE вес G154 должен ожидать расчёта");
            }
        }
    }


    // calculateProgram должен сохранять собственный вес и рассчитывать повторения, если упражнение — подтягивания.
    @Test
    void calculateProgram_shouldPreserveBodyweightAndCalculateReps_whenExerciseIsPullups() {
        // given
        Map<WorkoutExerciseKey, BigDecimal> rpes = Map.of();

        // when
        CalculatedProgram program = calculate(rpes);

        // then
        CalculatedProgram.ExerciseData pullups =
                exercise(program, 1, 1, 2);

        assertEquals(
                "Подтягивания (собственный вес)",
                pullups.exerciseName()
        );

        CalculatedProgram.SetData firstSet =
                pullups.sets().get(0);

        assertEquals(1, firstSet.blockNumber());

        // Вес собственный
        assertNull(firstSet.weight());
        assertEquals("собств.", firstSet.weightText());

        // Стартовые 8 повторений минус 2
        assertEquals(6, firstSet.repetitions());
        assertNull(firstSet.repetitionsText());
    }


    // calculateProgram должен обновлять второй блок и следующую неделю, если RPE равен 8.
    @Test
    void calculateProgram_shouldUpdateSecondBlockAndNextWeek_whenRpeIsEight() {
        // given
        CalculatedProgram initial = calculate(Map.of());

        // when
        CalculatedProgram updated = calculate(Map.of(
                new WorkoutExerciseKey(1, 1, 1), new BigDecimal("8")
        ));

        // then
        CalculatedProgram.ExerciseData before = exercise(initial, 1, 1, 1);
        CalculatedProgram.ExerciseData after = exercise(updated, 1, 1, 1);

        assertNull(before.sets().get(1).weight());
        assertWeight("80", before.sets().get(0));
        assertWeight("80", after.sets().get(0));

        // G154: RPE 8 -> 70 кг во втором блоке первой недели.
        after.sets().stream()
                .filter(set -> set.blockNumber() == 2)
                .forEach(set -> assertWeight("70", set));

        // J154: RPE первой недели влияет на первый блок второй недели.
        assertNull(exercise(initial, 2, 1, 1).sets().get(0).weight());
        assertWeight("80", exercise(updated, 2, 1, 1).sets().get(0));

        assertEquals(27, updated.workouts().size());
    }

    // calculateProgram должен изменять расчётный вес, если RPE отличается.
    @Test
    void calculateProgram_shouldChangeCalculatedWeight_whenRpeDiffers() {
        // given
        WorkoutExerciseKey checkpoint = new WorkoutExerciseKey(1, 1, 1);

        // when
        CalculatedProgram rpe8 = calculate(Map.of(checkpoint, new BigDecimal("8")));
        CalculatedProgram rpe9 = calculate(Map.of(checkpoint, new BigDecimal("9")));

        // then
        CalculatedProgram.SetData secondBlock8 =
                exercise(rpe8, 1, 1, 1).sets().get(1);
        CalculatedProgram.SetData secondBlock9 =
                exercise(rpe9, 1, 1, 1).sets().get(1);

        assertWeight("70", secondBlock8);
        assertWeight("67.5", secondBlock9);
        assertNotEquals(0, secondBlock8.weight().compareTo(secondBlock9.weight()));
    }

    // calculateProgram должен округлять вес с заданным шагом, если есть настройка округления.
    @Test
    void calculateProgram_shouldRoundWeightToCustomStep_whenRoundingSettingExists() {
        // given
        List<StrengthStart> starts = strengthStarts();

        RoundingSetting setting = new RoundingSetting();
        setting.setExercise(starts.get(0).getExercise());
        setting.setRoundingStep(new BigDecimal("7.5"));

        // when
        CalculatedProgram defaults = service.calculateProgram(
                starts, List.of(), Map.of()
        );
        CalculatedProgram custom = service.calculateProgram(
                starts, List.of(setting), Map.of()
        );

        // then
        assertWeight("80", exercise(defaults, 1, 1, 1).sets().get(0));
        assertWeight("82.5", exercise(custom, 1, 1, 1).sets().get(0));
    }

    // calculateProgram должен использовать заново загруженную книгу Excel при повторном расчёте.
    @Test
    void calculateProgram_shouldUseFreshWorkbook_whenCalculationIsRepeated() {
        // given
        CalculatedProgram initial = calculate(Map.of());

        // when
        calculate(Map.of(
                new WorkoutExerciseKey(1, 1, 1), new BigDecimal("8")
        ));
        CalculatedProgram repeatedInitial = calculate(Map.of());

        // then
        assertEquals(initial, repeatedInitial,
                "Новый вызов должен использовать чистый Excel-шаблон");
        assertNull(exercise(repeatedInitial, 1, 1, 1).sets().get(1).weight());
    }

    // calculateProgram должен отклонять упражнение, если для него нет соответствия в Excel.
    @Test
    void calculateProgram_shouldRejectExercise_whenExcelMappingIsMissing() {
        // given
        List<StrengthStart> starts = strengthStarts();
        starts.get(0).getExercise().setName("Несуществующее упражнение");

        // when
        Throwable exception = catchThrowable(
                () -> service.calculateProgram(starts, List.of(), Map.of())
        );

        // then
        assertInstanceOf(IllegalStateException.class, exception);
        assertTrue(exception.getMessage().contains("Нет ячеек для"));
    }

    // calculateProgram должен отклонять число повторений, если оно превышает предел таблицы Excel.
    @Test
    void calculateProgram_shouldRejectRepetitions_whenValueExceedsExcelTable() {
        // given
        List<StrengthStart> starts = strengthStarts();
        starts.get(3).setRepetitions(12); // Махи: таблица коэффициентов до 10

        // when
        Throwable exception = catchThrowable(
                () -> service.calculateProgram(starts, List.of(), Map.of())
        );

        // then
        assertInstanceOf(IllegalStateException.class, exception);
        assertTrue(exception.getMessage().contains("C157"),
                exception.getMessage());
    }

    // calculateProgram должен отклонять RPE, если его значение превышает предел таблицы Excel.
    @Test
    void calculateProgram_shouldRejectRpe_whenValueExceedsExcelTable() {
        // given
        Map<WorkoutExerciseKey, BigDecimal> invalidRpes = Map.of(
                new WorkoutExerciseKey(1, 1, 1), new BigDecimal("12")
        );

        // when
        Throwable exception = catchThrowable(() -> calculate(invalidRpes));

        // then
        assertInstanceOf(IllegalStateException.class, exception);
        assertTrue(exception.getMessage().contains("G154"), exception.getMessage());
    }

    private CalculatedProgram calculate(
            Map<WorkoutExerciseKey, BigDecimal> rpes
    ) {
        return service.calculateProgram(strengthStarts(), List.of(), rpes);
    }

    private List<StrengthStart> strengthStarts() {
        List<StrengthStart> starts = new ArrayList<>();

        for (int i = 0; i < NAMES.length; i++) {
            Exercise exercise = new Exercise();
            exercise.setName(NAMES[i]);

            StrengthStart start = new StrengthStart();
            start.setExercise(exercise);
            start.setWeight(new BigDecimal(WEIGHTS[i]));
            start.setRepetitions(REPS[i]);
            starts.add(start);
        }
        return starts;
    }

    private static CalculatedProgram.ExerciseData exercise(
            CalculatedProgram program,
            int week,
            int day,
            int position
    ) {
        return program.workouts().stream()
                .filter(workout -> workout.weekNumber() == week
                        && workout.dayNumber() == day)
                .flatMap(workout -> workout.exercises().stream())
                .filter(exercise -> exercise.position() == position)
                .findFirst()
                .orElseThrow(() -> new AssertionError(
                        "Не найдено упражнение: " + week + "/" + day
                                + "/" + position
                ));
    }

    private static void assertWeight(
            String expected,
            CalculatedProgram.SetData set
    ) {
        assertNotNull(set.weight(), "Вес должен быть рассчитан");
        assertEquals(0, new BigDecimal(expected).compareTo(set.weight()),
                "Неожиданный вес: " + set.weight());
    }
}
