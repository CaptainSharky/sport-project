package com.example.smarttrainingservice.repository;

import com.example.smarttrainingservice.entity.Workout;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface WorkoutRepository extends JpaRepository<Workout, UUID> {

    List<Workout> findByTrainingCycleIdOrderByWeekNumberAscDayNumber(UUID trainingCycleId);
}
