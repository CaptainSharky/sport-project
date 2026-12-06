package com.example.smarttrainingservice.controller;

import com.example.smarttrainingservice.entity.Exercise;
import com.example.smarttrainingservice.repository.ExerciseRepository;
import com.jayway.jsonpath.JsonPath;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

final class TrainingCycleTestFixture {

    private TrainingCycleTestFixture() {
    }

    static String createCycle(MockMvc mvc, ExerciseRepository exerciseRepository, UUID userId)
            throws Exception {
        List<Exercise> exercises = exerciseRepository.findAllByOrderBySortOrder();
        int[] weights = {80, 10, 150, 12, 100, 30, 35, 90, 24, 70, 45};
        int[] reps = {6, 8, 10, 10, 8, 8, 10, 8, 8, 10, 10};
        String starts = IntStream.range(0, weights.length)
                .mapToObj(i -> """
                        {"exerciseId": %d, "weight": %d, "repetitions": %d}
                        """.formatted(exercises.get(i).getId(), weights[i], reps[i]))
                .collect(Collectors.joining(","));
        return createCycle(mvc, userId, 1, starts);
    }

    static String createCycle(MockMvc mvc, UUID userId, int cycleNumber, String starts) throws Exception {
        MvcResult created = mvc.perform(post("/api/training-cycles")
                        .header("X-User-Id", userId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"strengthStartRequests": [%s]}
                                """.formatted(starts)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isString())
                .andExpect(jsonPath("$.cycleNumber").value(cycleNumber))
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.startedAt").exists())
                .andReturn();
        return readId(created, "$.id");
    }

    static String readId(MvcResult result, String path) throws Exception {
        return JsonPath.read(result.getResponse().getContentAsString(), path);
    }
}
