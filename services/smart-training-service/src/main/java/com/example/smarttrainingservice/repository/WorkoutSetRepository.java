package com.example.smarttrainingservice.repository;

import com.example.smarttrainingservice.entity.WorkoutSet;
import com.example.smarttrainingservice.entity.util.WorkoutSetStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface WorkoutSetRepository extends JpaRepository<WorkoutSet, UUID> {

    List<WorkoutSet> findByWorkoutExerciseIdOrderByBlockNumberAscSetNumberAsc(UUID workoutExerciseId);

    @EntityGraph(attributePaths = "workoutExercise")
    List<WorkoutSet> findByWorkoutExerciseWorkoutIdOrderByBlockNumberAscSetNumberAsc(UUID workoutId);

    @EntityGraph(attributePaths = "workoutExercise")
    List<WorkoutSet> findByWorkoutExerciseWorkoutTrainingCycleIdOrderByBlockNumberAscSetNumberAsc(UUID cycleId);

    @Query("""
            select s from WorkoutSet s
            join fetch s.workoutExercise e
            join fetch e.workout w
            where w.trainingCycle.id = :cycleId and e.exercise.id in :exerciseIds
              and s.blockNumber = 2 and s.status = :status
            order by w.weekNumber, w.dayNumber, e.position, s.setNumber
            """)
    List<WorkoutSet> findWorkingSets(UUID cycleId, List<Long> exerciseIds, WorkoutSetStatus status);

    @EntityGraph(attributePaths = "workoutExercise")
    List<WorkoutSet> findByWorkoutExerciseIdInAndBlockNumberAndStatus(
            List<UUID> workoutExerciseIds, Integer blockNumber, WorkoutSetStatus status);
}
