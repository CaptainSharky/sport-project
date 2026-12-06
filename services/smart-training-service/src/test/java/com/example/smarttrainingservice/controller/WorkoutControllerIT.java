package com.example.smarttrainingservice.controller;

import com.example.smarttrainingservice.repository.ExerciseRepository;
import com.jayway.jsonpath.JsonPath;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

import static com.example.smarttrainingservice.controller.TrainingCycleTestFixture.createCycle;
import static com.example.smarttrainingservice.controller.TrainingCycleTestFixture.readId;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class WorkoutControllerIT {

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
    private JdbcTemplate jdbc;

    // submitRpe должен пересчитывать второй блок, если первый блок завершён.
    @Test
    void submitRpe_shouldRecalculateSecondBlock_whenFirstBlockIsCompleted() throws Exception {
        UUID userId = UUID.randomUUID();
        String cycleId = createCycle(mvc, exerciseRepository, userId);

        MvcResult program = mvc.perform(get(CYCLES + "/{cycleId}/workouts", cycleId).header(USER_HEADER, userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cycleId").value(cycleId))
                .andExpect(jsonPath("$.workouts", hasSize(27)))
                .andExpect(jsonPath("$.workouts[0].weekNumber").value(1))
                .andExpect(jsonPath("$.workouts[0].dayNumber").value(1))
                .andExpect(jsonPath("$.workouts[0].exerciseCount").value(4))
                .andExpect(jsonPath("$.workouts[2].exerciseCount").value(5))
                .andExpect(jsonPath("$.workouts[26].weekNumber").value(9))
                .andExpect(jsonPath("$.workouts[26].dayNumber").value(3))
                .andReturn();
        String workoutId = readId(program, "$.workouts[0].workoutId");

        MvcResult details = mvc.perform(get("/api/workouts/{workoutId}", workoutId).header(USER_HEADER, userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PLANNED"))
                .andExpect(jsonPath("$.exercises", hasSize(4)))
                .andExpect(jsonPath("$.exercises[0].exerciseName").value("Жим штанги лёжа"))
                .andExpect(jsonPath("$.exercises[0].sets", hasSize(4)))
                .andExpect(jsonPath("$.exercises[0].sets[0].blockNumber").value(1))
                .andExpect(jsonPath("$.exercises[0].sets[0].plannedWeight").value(80.0))
                .andExpect(jsonPath("$.exercises[0].sets[1].blockNumber").value(2))
                .andExpect(jsonPath("$.exercises[0].sets[1].plannedWeight").doesNotExist())
                .andReturn();
        String exerciseId = readId(details, "$.exercises[0].id");
        String setId = readId(details, "$.exercises[0].sets[0].id");

        mvc.perform(post("/api/workouts/{workoutId}/start", workoutId).header(USER_HEADER, userId))
                .andExpect(status().isNoContent());

        mvc.perform(patch("/api/workout-sets/{setId}", setId)
                        .header(USER_HEADER, userId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"actualWeight\": 80, \"actualReps\": 3}"))
                .andExpect(status().isNoContent());
        mvc.perform(post("/api/workout-exercises/{exerciseId}/rpe", exerciseId)
                        .header(USER_HEADER, userId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rpe\": 8}"))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/workouts/{workoutId}", workoutId).header(USER_HEADER, userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exercises[0].checkpointRpe").value(8.0))
                .andExpect(jsonPath("$.exercises[0].sets[0].status").value("COMPLETED"))
                .andExpect(jsonPath("$.exercises[0].sets[0].actualWeight").value(80.0))
                .andExpect(jsonPath("$.exercises[0].sets[0].actualReps").value(3))
                .andExpect(jsonPath("$.exercises[0].sets[1].status").value("PENDING"))
                .andExpect(jsonPath("$.exercises[0].sets[1].plannedWeight").value(70.0));

        mvc.perform(get("/api/workouts/{workoutId}", workoutId).header(USER_HEADER, UUID.randomUUID()))
                .andExpect(status().isForbidden());
    }

    @Test
    void workoutFlow_shouldResumeAndCompleteExplicitly_whenResultsAreSaved() throws Exception {
        UUID userId = UUID.randomUUID();
        String cycleId = createCycle(mvc, exerciseRepository, userId);
        String workoutId = workoutId(userId, cycleId, 0);
        Long benchId = exerciseRepository.findAllByOrderBySortOrder().getFirst().getId();
        MvcResult details = details(userId, workoutId);
        String testSet = readId(details, "$.exercises[0].sets[0].id");
        String workSet = readId(details, "$.exercises[0].sets[1].id");
        String laterSet = readId(details, "$.exercises[0].sets[2].id");
        String bench = readId(details, "$.exercises[0].id");

        mvc.perform(post("/api/workouts/{id}/start", workoutId).header(USER_HEADER, UUID.randomUUID()))
                .andExpect(status().isForbidden());
        mvc.perform(saveSet(userId, testSet, "80")).andExpect(status().isConflict());
        mvc.perform(post("/api/workouts/{id}/start", workoutId).header(USER_HEADER, userId))
                .andExpect(status().isNoContent());
        mvc.perform(post("/api/workouts/{id}/complete", workoutId).header(USER_HEADER, userId))
                .andExpect(status().isConflict());
        mvc.perform(saveSet(UUID.randomUUID(), testSet, "80")).andExpect(status().isForbidden());
        mvc.perform(saveSet(userId, workSet, "70")).andExpect(status().isConflict());
        mvc.perform(saveSet(userId, testSet, "80")).andExpect(status().isNoContent());
        mvc.perform(saveSet(userId, testSet, "80.00")).andExpect(status().isNoContent());
        mvc.perform(saveSet(userId, testSet, "81")).andExpect(status().isConflict());
        mvc.perform(saveSet(userId, workSet, "70")).andExpect(status().isConflict());

        for (String value : new String[]{"null", "5.9", "10.1", "8.55"}) {
            mvc.perform(rpe(userId, bench, value)).andExpect(status().isBadRequest());
        }
        try (var executor = Executors.newFixedThreadPool(2)) {
            var ready = new CountDownLatch(1);
            var first = executor.submit(() -> {
                ready.await();
                return mvc.perform(rpe(userId, bench, "8.5")).andReturn().getResponse().getStatus();
            });
            var second = executor.submit(() -> {
                ready.await();
                return mvc.perform(rpe(userId, bench, "9")).andReturn().getResponse().getStatus();
            });
            ready.countDown();
            assertThat(new int[]{first.get(20, TimeUnit.SECONDS), second.get(20, TimeUnit.SECONDS)})
                    .containsExactlyInAnyOrder(204, 409);
        }
        Number savedRpe = JsonPath.read(
                details(userId, workoutId).getResponse().getContentAsString(), "$.exercises[0].checkpointRpe");
        mvc.perform(rpe(userId, bench, savedRpe.toString())).andExpect(status().isNoContent());
        mvc.perform(saveSet(userId, laterSet, "70")).andExpect(status().isConflict());
        mvc.perform(post("/api/workouts/{id}/start", workoutId).header(USER_HEADER, userId))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/workouts/{id}", workoutId).header(USER_HEADER, userId))
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.exercises[0].status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.exercises[0].sets[0].actualWeight").value(80));

        finishSets(userId, workoutId);
        mvc.perform(get("/api/workouts/{id}", workoutId).header(USER_HEADER, userId))
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.exercises[*].status", everyItem(is("COMPLETED"))));
        mvc.perform(post("/api/workouts/{id}/complete", workoutId).header(USER_HEADER, userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cycleCompleted").value(false));
        mvc.perform(saveSet(userId, testSet, "80")).andExpect(status().isConflict());
        mvc.perform(rpe(userId, bench, savedRpe.toString())).andExpect(status().isConflict());
        mvc.perform(post("/api/workouts/{id}/start", workoutId).header(USER_HEADER, userId))
                .andExpect(status().isConflict());

        mvc.perform(get("/api/progress/exercises/{id}", benchId).header(USER_HEADER, userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.weeklyProgress", hasSize(1)))
                .andExpect(jsonPath("$.weeklyProgress[0].weight").value(90))
                .andExpect(jsonPath("$.weeklyProgress[0].repetitions").value(6))
                .andExpect(jsonPath("$.weeklyProgress[0].rpe").value(savedRpe.doubleValue()))
                .andExpect(jsonPath("$.history", hasSize(3)));
        Long pullups = exerciseRepository.findAllByOrderBySortOrder().get(1).getId();
        mvc.perform(get("/api/progress/exercises/{id}", pullups).header(USER_HEADER, userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.weeklyProgress[0].weight").doesNotExist())
                .andExpect(jsonPath("$.weeklyProgress[0].repetitions").value(6));
        mvc.perform(get("/api/progress/exercises/{id}", benchId).header(USER_HEADER, UUID.randomUUID())
                        .param("cycleId", cycleId))
                .andExpect(status().isForbidden());
    }

    @Test
    void lastWorkout_shouldCloseCycleAndKeepHistory_whenNextCycleIsCreated() throws Exception {
        UUID userId = UUID.randomUUID();
        mvc.perform(get("/api/strength-starts/exists").header(USER_HEADER, userId))
                .andExpect(status().isOk()).andExpect(jsonPath("$.exists").value(false));
        String cycleId = createCycle(mvc, exerciseRepository, userId);
        mvc.perform(get("/api/strength-starts/exists").header(USER_HEADER, userId))
                .andExpect(status().isOk()).andExpect(jsonPath("$.exists").value(true));
        String lastWorkout = workoutId(userId, cycleId, 26);
        String firstWorkout = workoutId(userId, cycleId, 0);
        String secondWeek = workoutId(userId, cycleId, 3);

        // Импортируем старую историю с отсутствующими датами и записываем подходы последней тренировки.
        jdbc.update("update workouts set status = 'COMPLETED' where training_cycle_id = ? and id <> ?",
                UUID.fromString(cycleId), UUID.fromString(lastWorkout));
        seedResults(firstWorkout, 120);
        seedResults(secondWeek, 95);
        UUID secondWeekId = UUID.fromString(secondWeek);
        jdbc.update("""
                update workout_sets
                set actual_weight = case set_number when 1 then 110 when 4 then 85 else actual_weight end,
                    actual_reps = case set_number when 3 then 6 when 4 then 8 else 5 end
                where workout_exercise_id in (select id from workout_exercises where workout_id = ? and position = 1)
                """, secondWeekId);
        seedResults(lastWorkout, 90);
        jdbc.update("""
                update workout_sets
                set actual_weight = case set_number when 2 then 20 else null end,
                    actual_reps = case set_number when 1 then 15 when 3 then 9 else 7 end
                where workout_exercise_id in (select id from workout_exercises where workout_id = ? and position = 4)
                """, UUID.fromString(lastWorkout));

        mvc.perform(get(CYCLES + "/{id}/results", cycleId).header(USER_HEADER, userId))
                .andExpect(status().isConflict());
        mvc.perform(post("/api/workouts/{id}/start", lastWorkout).header(USER_HEADER, userId))
                .andExpect(status().isNoContent());
        mvc.perform(post("/api/workouts/{id}/complete", lastWorkout).header(USER_HEADER, userId))
                .andExpect(status().isOk()).andExpect(jsonPath("$.cycleCompleted").value(true));
        mvc.perform(post("/api/workouts/{id}/complete", lastWorkout).header(USER_HEADER, userId))
                .andExpect(status().isOk()).andExpect(jsonPath("$.cycleCompleted").value(true));
        mvc.perform(post("/api/workouts/{id}/complete", firstWorkout).header(USER_HEADER, userId))
                .andExpect(status().isOk()).andExpect(jsonPath("$.cycleCompleted").value(false));
        mvc.perform(patch(CYCLES + "/{id}/complete", cycleId).header(USER_HEADER, userId))
                .andExpect(status().isNoContent());
        mvc.perform(get(CYCLES + "/active").header(USER_HEADER, userId))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/strength-starts/exists").header(USER_HEADER, userId))
                .andExpect(status().isOk()).andExpect(jsonPath("$.exists").value(true));
        MvcResult results = mvc.perform(get(CYCLES + "/{id}/results", cycleId).header(USER_HEADER, userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cycleId").value(cycleId))
                .andExpect(jsonPath("$.exercises", hasSize(11)))
                .andExpect(jsonPath("$.exercises[0].previousWeight").value(80))
                .andExpect(jsonPath("$.exercises[0].previousReps").value(6))
                .andExpect(jsonPath("$.exercises[0].recommendedWeight").value(95))
                .andExpect(jsonPath("$.exercises[0].recommendedReps").value(6))
                .andExpect(jsonPath("$.exercises[1].previousWeight").value(10))
                .andExpect(jsonPath("$.exercises[1].recommendedWeight").doesNotExist())
                .andExpect(jsonPath("$.exercises[1].recommendedReps").value(9))
                .andExpect(jsonPath("$.exercises[4].recommendedWeight").value(100))
                .andExpect(jsonPath("$.exercises[4].recommendedReps").value(8))
                .andReturn();
        List<Map<String, Object>> defaults = JsonPath.read(results.getResponse().getContentAsString(), "$.exercises");
        mvc.perform(get(CYCLES + "/{id}/results", cycleId).header(USER_HEADER, UUID.randomUUID()))
                .andExpect(status().isForbidden());

        Long benchId = exerciseRepository.findAllByOrderBySortOrder().getFirst().getId();
        String progressUrl = "/api/progress/exercises/{id}";
        mvc.perform(get(progressUrl, benchId).header(USER_HEADER, userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstWeight").value(120))
                .andExpect(jsonPath("$.lastWeight").value(95))
                .andExpect(jsonPath("$.weightIncrease").value(-25));
        mvc.perform(patch("/api/rounding-settings/{id}", benchId).header(USER_HEADER, userId)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"roundingStep\":5}"))
                .andExpect(status().isNoContent());
        defaults.getFirst().put("recommendedReps", 5);
        String nextCycle = createCycle(mvc, userId, 2, toStarts(defaults));
        String nextWorkout = workoutId(userId, nextCycle, 0);
        mvc.perform(get("/api/workouts/{id}", nextWorkout).header(USER_HEADER, userId))
                .andExpect(jsonPath("$.status").value("PLANNED"))
                .andExpect(jsonPath("$.weekNumber").value(1))
                .andExpect(jsonPath("$.exercises[0].checkpointRpe").doesNotExist())
                .andExpect(jsonPath("$.exercises[0].sets[0].plannedWeight").value(90))
                .andExpect(jsonPath("$.exercises[0].sets[0].actualWeight").doesNotExist());
        mvc.perform(get(CYCLES + "/{id}/strength-starts", nextCycle).header(USER_HEADER, userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].weight").value(95))
                .andExpect(jsonPath("$[0].repetitions").value(5));
        mvc.perform(get("/api/rounding-settings").header(USER_HEADER, userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.exerciseId == " + benchId + ")].roundingStep",
                        contains(5.0)));
        mvc.perform(get(progressUrl, benchId).header(USER_HEADER, userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.weeklyProgress", hasSize(0)))
                .andExpect(jsonPath("$.firstWeight").doesNotExist());
        mvc.perform(get(progressUrl, benchId).header(USER_HEADER, userId).param("cycleId", cycleId))
                .andExpect(status().isOk()).andExpect(jsonPath("$.firstWeight").value(120));

        mvc.perform(get("/api/workouts/history").header(USER_HEADER, userId).param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].workoutId").value(lastWorkout))
                .andExpect(jsonPath("$[0].cycleNumber").value(1))
                .andExpect(jsonPath("$[0].completedAt").isString());
        mvc.perform(get("/api/workouts/history").header(USER_HEADER, userId).param("size", "1").param("page", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].workoutId").value(workoutId(userId, cycleId, 25)))
                .andExpect(jsonPath("$[0].completedAt").doesNotExist());
        mvc.perform(get("/api/workouts/history").header(USER_HEADER, UUID.randomUUID()))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(0)));
        mvc.perform(get("/api/workouts/history").header(USER_HEADER, userId).param("size", "101"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void results_shouldPreserveHighReps_whenNewCycleRequiresManualEdit() throws Exception {
        UUID userId = UUID.randomUUID();
        String cycleId = createCycle(mvc, exerciseRepository, userId);
        String completedWorkout = workoutId(userId, cycleId, 0);
        String unfinishedWorkout = workoutId(userId, cycleId, 3);

        // Старый цикл мог быть завершён вручную до появления проверки всех тренировок.
        jdbc.update("update training_cycles set status = 'COMPLETED', completed_at = current_timestamp where id = ?",
                UUID.fromString(cycleId));
        jdbc.update("update workouts set status = 'COMPLETED', completed_at = current_timestamp where id = ?",
                UUID.fromString(completedWorkout));
        jdbc.update("update workouts set status = 'IN_PROGRESS' where id = ?", UUID.fromString(unfinishedWorkout));
        seedResults(completedWorkout, 80);
        seedResults(unfinishedWorkout, 130);
        jdbc.update("""
                update workout_sets set actual_reps = 12
                where block_number = 2 and set_number = 2
                  and workout_exercise_id in (select id from workout_exercises where workout_id = ? and position = 1)
                """, UUID.fromString(completedWorkout));

        MvcResult results = mvc.perform(get(CYCLES + "/{id}/results", cycleId).header(USER_HEADER, userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exercises[0].recommendedWeight").value(80))
                .andExpect(jsonPath("$.exercises[0].recommendedReps").value(12))
                .andReturn();
        List<Map<String, Object>> defaults = JsonPath.read(results.getResponse().getContentAsString(), "$.exercises");
        mvc.perform(post(CYCLES).header(USER_HEADER, userId).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"strengthStartRequests\":[%s]}".formatted(toStarts(defaults))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Количество повторений должно быть от 1 до 10"));
        mvc.perform(get(CYCLES + "/active").header(USER_HEADER, userId)).andExpect(status().isNoContent());

        defaults.getFirst().put("recommendedReps", 10);
        String nextCycle = createCycle(mvc, userId, 2, toStarts(defaults));
        mvc.perform(get(CYCLES + "/{id}/strength-starts", nextCycle).header(USER_HEADER, userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].repetitions").value(10));
        mvc.perform(get(CYCLES + "/{id}/results", cycleId).header(USER_HEADER, userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exercises[0].recommendedReps").value(12));
    }

    private static String toStarts(List<Map<String, Object>> defaults) {
        return defaults.stream().map(exercise -> """
                {"exerciseId":%s,"weight":%s,"repetitions":%s}
                """.formatted(exercise.get("exerciseId"), exercise.get("recommendedWeight"),
                exercise.get("recommendedReps"))).collect(Collectors.joining(","));
    }

    private MockHttpServletRequestBuilder saveSet(
            UUID userId, String setId, String weight
    ) {
        return patch("/api/workout-sets/{id}", setId).header(USER_HEADER, userId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"actualWeight\":%s,\"actualReps\":6}".formatted(weight));
    }

    private MockHttpServletRequestBuilder rpe(
            UUID userId, String exerciseId, String rpe
    ) {
        return post("/api/workout-exercises/{id}/rpe", exerciseId).header(USER_HEADER, userId)
                .contentType(MediaType.APPLICATION_JSON).content("{\"rpe\":%s}".formatted(rpe));
    }

    private MvcResult details(UUID userId, String workoutId) throws Exception {
        return mvc.perform(get("/api/workouts/{id}", workoutId).header(USER_HEADER, userId))
                .andExpect(status().isOk()).andReturn();
    }

    private String workoutId(UUID userId, String cycleId, int index) throws Exception {
        return readId(mvc.perform(get(CYCLES + "/{id}/workouts", cycleId).header(USER_HEADER, userId))
                .andExpect(status().isOk()).andReturn(), "$.workouts[" + index + "].workoutId");
    }

    private void finishSets(UUID userId, String workoutId) throws Exception {
        var document = JsonPath.parse(details(userId, workoutId).getResponse().getContentAsString());
        List<Map<String, Object>> exercises = document.read("$.exercises");
        for (int position = 0; position < exercises.size(); position++) {
            String path = "$.exercises[" + position + "]";
            String exercise = document.read(path + ".id");
            String name = document.read(path + ".exerciseName");
            String weight = name.contains("собственный вес") ? "null" : "90";
            List<Map<String, Object>> sets = document.read(path + ".sets");
            for (var set : sets) {
                if (set.get("blockNumber").equals(1) && set.get("status").equals("PENDING")) {
                    mvc.perform(saveSet(userId, (String) set.get("id"), weight)).andExpect(status().isNoContent());
                }
            }
            if (document.read(path + ".checkpointRpe") == null) {
                mvc.perform(rpe(userId, exercise, "8")).andExpect(status().isNoContent());
            }
            for (var set : sets) {
                if (set.get("blockNumber").equals(2)) {
                    mvc.perform(saveSet(userId, (String) set.get("id"), weight)).andExpect(status().isNoContent());
                }
            }
        }
    }

    private void seedResults(String workoutId, int weight) {
        UUID id = UUID.fromString(workoutId);
        jdbc.update("update workout_exercises set status = 'COMPLETED', checkpoint_rpe = 8 where workout_id = ?", id);
        jdbc.update("""
                update workout_sets set status = 'COMPLETED', actual_weight = ?, actual_reps = 5, completed_at = current_timestamp
                where workout_exercise_id in (select id from workout_exercises where workout_id = ?)
                """, weight, id);
    }

    // completeSet должен возвращать HTTP 400, если тело запроса имеет неверный формат.
    @Test
    void completeSet_shouldReturnBadRequest_whenBodyIsMalformed() throws Exception {
        mvc.perform(patch("/api/workout-sets/{setId}", UUID.randomUUID())
                        .header(USER_HEADER, UUID.randomUUID())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"actualReps\":"))
                .andExpect(status().isBadRequest());
    }
}
