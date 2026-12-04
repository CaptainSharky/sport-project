package com.example.smarttrainingservice.repository;

import com.example.smarttrainingservice.entity.StrengthStart;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface StrengthStartRepository extends JpaRepository<StrengthStart, UUID> {

    List<StrengthStart> findByTrainingCycleId(UUID trainingCycleId);
}
