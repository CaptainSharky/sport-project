package com.example.smarttrainingservice.controller;

import com.example.smarttrainingservice.entity.util.CycleStatus;
import com.example.smarttrainingservice.repository.ExerciseRepository;
import com.example.smarttrainingservice.repository.TrainingCycleRepository;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static com.example.smarttrainingservice.controller.TrainingCycleTestFixture.createCycle;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class TrainingCycleControllerIT {

    private static final String USER_HEADER = "X-User-Id";
    private static final String CYCLES = "/api/training-cycles";

    @Container
    private static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:17");

    @DynamicPropertySource
    static void configurePostgres(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ExerciseRepository exerciseRepository;

    @Autowired
    private TrainingCycleRepository trainingCycleRepository;

    @Autowired
    private JdbcTemplate jdbc;

    // Активный цикл нельзя завершить до выполнения программы.
    @Test
    void completeCycle_shouldKeepCycleActive_whenWorkoutsArePending() throws Exception {
        UUID userId = UUID.randomUUID();
        mvc.perform(get(CYCLES + "/active").header(USER_HEADER, userId))
                .andExpect(status().isNoContent());

        String cycleId = createCycle(mvc, exerciseRepository, userId);
        mvc.perform(get(CYCLES + "/active").header(USER_HEADER, userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(cycleId))
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        mvc.perform(patch(CYCLES + "/{cycleId}/complete", cycleId).header(USER_HEADER, UUID.randomUUID()))
                .andExpect(status().isForbidden());

        mvc.perform(patch(CYCLES + "/{cycleId}/complete", cycleId).header(USER_HEADER, userId))
                .andExpect(status().isConflict());
        mvc.perform(get(CYCLES + "/active").header(USER_HEADER, userId))
                .andExpect(status().isOk());

        var cycle = trainingCycleRepository.findById(UUID.fromString(cycleId)).orElseThrow();
        assertThat(cycle.getStatus()).isEqualTo(CycleStatus.ACTIVE);
        assertThat(cycle.getCompletedAt()).isNull();
    }

    @Test
    void settings_shouldRecalculateFutureWorkoutsAndRollback_whenProgramIsInvalid() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID cycleId = UUID.fromString(createCycle(mvc, exerciseRepository, userId));
        var exercises = exerciseRepository.findAllByOrderBySortOrder();
        Long bench = exercises.getFirst().getId();
        Long pullups = exercises.get(1).getId();
        String startsPath = CYCLES + "/{id}/strength-starts";

        mvc.perform(get(startsPath, cycleId).header(USER_HEADER, userId))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(11)))
                .andExpect(jsonPath("$[0].exerciseId").value(bench))
                .andExpect(jsonPath("$[0].weight").value(80));
        mvc.perform(get(startsPath, cycleId).header(USER_HEADER, UUID.randomUUID()))
                .andExpect(status().isForbidden());

        List<UUID> firstWeek = jdbc.queryForList(
                "select id from workouts where training_cycle_id = ? and week_number = 1 order by day_number",
                UUID.class, cycleId);
        UUID firstWorkout = firstWeek.getFirst();
        UUID firstExercise = jdbc.queryForObject(
                "select id from workout_exercises where workout_id = ? and position = 1", UUID.class, firstWorkout);
        UUID testSet = jdbc.queryForObject(
                "select id from workout_sets where workout_exercise_id = ? and set_number = 1", UUID.class, firstExercise);
        mvc.perform(post("/api/workouts/{id}/start", firstWorkout).header(USER_HEADER, userId))
                .andExpect(status().isNoContent());
        mvc.perform(patch("/api/workout-sets/{id}", testSet).header(USER_HEADER, userId)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"actualWeight\":80,\"actualReps\":3}"))
                .andExpect(status().isNoContent());
        mvc.perform(post("/api/workout-exercises/{id}/rpe", firstExercise).header(USER_HEADER, userId)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"rpe\":8}"))
                .andExpect(status().isNoContent());
        jdbc.update("update workouts set status = 'COMPLETED' where id = ?", firstWorkout);
        jdbc.update("update workouts set status = 'IN_PROGRESS' where id = ?", firstWeek.get(1));
        jdbc.update("update workouts set status = 'SKIPPED' where id = ?", firstWeek.get(2));
        jdbc.update("update workout_exercises set checkpoint_rpe = 8 where workout_id = ?", firstWeek.get(0));
        jdbc.update("""
                update workout_sets set actual_weight = 80, actual_reps = 3, status = 'COMPLETED', completed_at = current_timestamp
                where block_number = 1
                  and workout_exercise_id in (select id from workout_exercises where workout_id = ?)
                """, firstWeek.get(0));
        List<Map<String, Object>> preserved = firstWeekSets(cycleId);
        BigDecimal beforeStrength = nextBenchWeight(cycleId);

        String starts = """
                {"strengthStartRequests":[{"exerciseId":%d,"weight":85,"repetitions":7},
                                          {"exerciseId":%d,"weight":null,"repetitions":8}]}
                """.formatted(bench, pullups);
        mvc.perform(patch(startsPath, cycleId).header(USER_HEADER, UUID.randomUUID())
                        .contentType(MediaType.APPLICATION_JSON).content(starts))
                .andExpect(status().isForbidden());
        mvc.perform(patch(startsPath, cycleId).header(USER_HEADER, userId)
                        .contentType(MediaType.APPLICATION_JSON).content(starts))
                .andExpect(status().isNoContent());
        mvc.perform(get(startsPath, cycleId).header(USER_HEADER, userId))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(11)))
                .andExpect(jsonPath("$[0].weight").value(85))
                .andExpect(jsonPath("$[0].repetitions").value(7))
                .andExpect(jsonPath("$[1].weight").doesNotExist());
        BigDecimal beforeRounding = nextBenchWeight(cycleId);
        assertThat(beforeRounding).isNotEqualByComparingTo(beforeStrength);

        String rounding = "/api/rounding-settings/{id}";
        mvc.perform(patch(rounding, bench).header(USER_HEADER, userId)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"roundingStep\":0}"))
                .andExpect(status().isBadRequest());
        mvc.perform(patch(rounding, bench).header(USER_HEADER, userId)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"roundingStep\":13}"))
                .andExpect(status().isNoContent());
        BigDecimal recalculated = nextBenchWeight(cycleId);
        assertThat(recalculated).isNotEqualByComparingTo(beforeRounding);
        assertThat(firstWeekSets(cycleId)).isEqualTo(preserved);

        // Создаём несовпадение структуры с Excel после подходов первого упражнения.
        jdbc.update("""
                delete from workout_sets where set_number = 1 and workout_exercise_id in (
                    select e.id from workout_exercises e join workouts w on w.id = e.workout_id
                    where w.training_cycle_id = ? and w.week_number = 2 and w.day_number = 1 and e.position = 2)
                """, cycleId);
        assertThatThrownBy(() -> mvc.perform(patch(startsPath, cycleId).header(USER_HEADER, userId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(starts.replace("85", "105"))))
                .hasRootCauseInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> mvc.perform(patch(rounding, bench).header(USER_HEADER, userId)
                .contentType(MediaType.APPLICATION_JSON).content("{\"roundingStep\":5}")))
                .hasRootCauseInstanceOf(IllegalStateException.class);

        assertThat(nextBenchWeight(cycleId)).isEqualByComparingTo(recalculated);
        assertThat(jdbc.queryForObject("select weight from strength_starts where training_cycle_id = ? and exercise_id = ?",
                BigDecimal.class, cycleId, bench)).isEqualByComparingTo("85");
        assertThat(jdbc.queryForObject("select rounding_step from rounding_settings where user_id = ? and exercise_id = ?",
                BigDecimal.class, userId, bench)).isEqualByComparingTo("13");
    }

    @Test
    void createCycle_shouldRejectPartialStarts_whenRequiredExercisesAreAbsent() throws Exception {
        UUID userId = UUID.randomUUID();
        mvc.perform(post(CYCLES).header(USER_HEADER, userId).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"strengthStartRequests\":[{\"exerciseId\":1,\"weight\":0,\"repetitions\":6}]}"))
                .andExpect(status().isBadRequest());
        mvc.perform(get(CYCLES + "/active").header(USER_HEADER, userId)).andExpect(status().isNoContent());
    }

    private List<Map<String, Object>> firstWeekSets(UUID cycleId) {
        return jdbc.queryForList("""
                select s.*, e.checkpoint_rpe from workout_sets s
                join workout_exercises e on e.id = s.workout_exercise_id
                join workouts w on w.id = e.workout_id
                where w.training_cycle_id = ? and w.week_number = 1
                order by w.day_number, e.position, s.set_number
                """, cycleId);
    }

    private BigDecimal nextBenchWeight(UUID cycleId) {
        return jdbc.queryForObject("""
                select s.planned_weight from workout_sets s
                join workout_exercises e on e.id = s.workout_exercise_id
                join workouts w on w.id = e.workout_id
                where w.training_cycle_id = ? and w.week_number = 2 and w.day_number = 1
                  and e.position = 1 and s.set_number = 1
                """, BigDecimal.class, cycleId);
    }

    // getActiveCycle должен возвращать HTTP 400, если заголовок пользователя отсутствует.
    @Test
    void getActiveCycle_shouldReturnBadRequest_whenUserHeaderIsMissing() throws Exception {
        mvc.perform(get(CYCLES + "/active"))
                .andExpect(status().isBadRequest());
    }
}
