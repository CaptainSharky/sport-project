package com.example.smarttrainingservice.controller;

import com.example.smarttrainingservice.entity.util.CycleStatus;
import com.example.smarttrainingservice.repository.ExerciseRepository;
import com.example.smarttrainingservice.repository.TrainingCycleRepository;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.util.UUID;

import static com.example.smarttrainingservice.controller.TrainingCycleTestFixture.createCycle;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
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

    // completeCycle должен убирать цикл из активных, если его завершает владелец.
    @Test
    void completeCycle_shouldRemoveActiveCycle_whenOwnerCompletesIt() throws Exception {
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
                .andExpect(status().isNoContent());
        mvc.perform(get(CYCLES + "/active").header(USER_HEADER, userId))
                .andExpect(status().isNoContent());

        var cycle = trainingCycleRepository.findById(UUID.fromString(cycleId)).orElseThrow();
        assertThat(cycle.getStatus()).isEqualTo(CycleStatus.COMPLETED);
        assertThat(cycle.getCompletedAt()).isNotNull();
    }

    // getActiveCycle должен возвращать HTTP 400, если заголовок пользователя отсутствует.
    @Test
    void getActiveCycle_shouldReturnBadRequest_whenUserHeaderIsMissing() throws Exception {
        mvc.perform(get(CYCLES + "/active"))
                .andExpect(status().isBadRequest());
    }
}
