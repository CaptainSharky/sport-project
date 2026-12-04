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
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.util.UUID;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class RoundingSettingControllerIT {

    private static final String USER_HEADER = "X-User-Id";
    private static final String ROUNDING_SETTINGS = "/api/rounding-settings";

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

    // updateSetting должен менять шаг только для пользователя, отправившего запрос, если шаг корректен.
    @Test
    void updateSetting_shouldChangeStepOnlyForRequestingUser_whenStepIsValid() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID otherUserId = UUID.randomUUID();
        long exerciseId = exerciseRepository.findAllByOrderBySortOrder().getFirst().getId();
        String setting = "$[?(@.exerciseId == " + exerciseId + ")].roundingStep";

        mvc.perform(get(ROUNDING_SETTINGS).header(USER_HEADER, userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(11)))
                .andExpect(jsonPath(setting, contains(2.5)));

        mvc.perform(patch(ROUNDING_SETTINGS + "/{exerciseId}", exerciseId)
                        .header(USER_HEADER, userId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"roundingStep\": 7.5}"))
                .andExpect(status().isNoContent());

        mvc.perform(get(ROUNDING_SETTINGS).header(USER_HEADER, userId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(11)))
                .andExpect(jsonPath(setting, contains(7.5)));
        mvc.perform(get(ROUNDING_SETTINGS).header(USER_HEADER, otherUserId))
                .andExpect(status().isOk())
                .andExpect(jsonPath(setting, contains(2.5)));
    }

    // getSettings должен возвращать HTTP 400, если идентификатор пользователя некорректен.
    @Test
    void getSettings_shouldReturnBadRequest_whenUserIdIsInvalid() throws Exception {
        mvc.perform(get(ROUNDING_SETTINGS).header(USER_HEADER, "invalid-uuid"))
                .andExpect(status().isBadRequest());
    }
}
