package com.example.smarttrainingservice.repository;

import com.example.smarttrainingservice.entity.WorkoutExercise;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface WorkoutExerciseRepository extends JpaRepository<WorkoutExercise, UUID> {

    List<WorkoutExercise> findByWorkoutIdOrderByPosition(UUID workoutId);

    List<WorkoutExercise> findByWorkoutTrainingCycleIdAndCheckpointRpeIsNotNull(UUID trainingCycleId);
}
