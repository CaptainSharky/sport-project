package com.example.smarttrainingservice.repository;

import com.example.smarttrainingservice.entity.RoundingSetting;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RoundingSettingRepository extends JpaRepository<RoundingSetting, UUID> {

    @EntityGraph(attributePaths = "exercise")
    List<RoundingSetting> findByUserId(UUID userId);

    Optional<RoundingSetting> findByUserIdAndExerciseId(UUID userId, Long exerciseId);
}
