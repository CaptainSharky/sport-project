package com.example.smarttrainingservice.controller;

import com.example.smarttrainingservice.repository.ExerciseRepository;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.util.UUID;

import static com.example.smarttrainingservice.controller.TrainingCycleTestFixture.createCycle;
import static com.example.smarttrainingservice.controller.TrainingCycleTestFixture.readId;
import static org.hamcrest.Matchers.hasSize;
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
