package com.example.smarttrainingservice.repository;

import com.example.smarttrainingservice.entity.WorkoutExercise;
import com.example.smarttrainingservice.entity.util.WorkoutSetStatus;
import com.example.smarttrainingservice.entity.util.WorkoutStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface WorkoutExerciseRepository extends JpaRepository<WorkoutExercise, UUID> {

    @EntityGraph(attributePaths = "exercise")
    List<WorkoutExercise> findByWorkoutIdOrderByPosition(UUID workoutId);

    @EntityGraph(attributePaths = "workout")
    List<WorkoutExercise> findByWorkoutTrainingCycleIdOrderByPosition(UUID trainingCycleId);

    @EntityGraph(attributePaths = "workout")

    List<WorkoutExercise> findByWorkoutTrainingCycleIdAndCheckpointRpeIsNotNull(UUID trainingCycleId);

    @Query("""
            select e from WorkoutExercise e join fetch e.workout w
            where w.trainingCycle.id = :cycleId and w.status = :workoutStatus
              and exists (select s.id from WorkoutSet s where s.workoutExercise = e and s.status = :setStatus)
            order by w.completedAt desc nulls last, w.weekNumber desc, w.dayNumber desc
            """)
    List<WorkoutExercise> findPerformedExercises(UUID cycleId, WorkoutStatus workoutStatus, WorkoutSetStatus setStatus);
}
