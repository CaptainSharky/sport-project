package com.example.smarttrainingservice.repository;

import com.example.smarttrainingservice.entity.StrengthStart;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface StrengthStartRepository extends JpaRepository<StrengthStart, UUID> {

    @EntityGraph(attributePaths = "exercise")
    List<StrengthStart> findByTrainingCycleIdOrderByExerciseSortOrder(UUID trainingCycleId);

    boolean existsByTrainingCycleUserId(UUID userId);
}
