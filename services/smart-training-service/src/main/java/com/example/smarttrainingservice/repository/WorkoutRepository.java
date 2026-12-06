package com.example.smarttrainingservice.repository;

import com.example.smarttrainingservice.dto.WorkoutHistoryResponse;
import com.example.smarttrainingservice.dto.WorkoutResponse;
import com.example.smarttrainingservice.entity.Workout;
import com.example.smarttrainingservice.entity.util.WorkoutStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface WorkoutRepository extends JpaRepository<Workout, UUID> {

    List<Workout> findByTrainingCycleIdOrderByWeekNumberAscDayNumber(UUID trainingCycleId);

    long countByTrainingCycleIdAndStatus(UUID cycleId, WorkoutStatus status);

    @Query("""
            select new com.example.smarttrainingservice.dto.WorkoutResponse(
                w.id, w.weekNumber, w.dayNumber, w.status,
                (select count(e) from WorkoutExercise e where e.workout = w))
            from Workout w where w.trainingCycle.id = :cycleId
            order by w.weekNumber, w.dayNumber
            """)
    List<WorkoutResponse> findProgramWorkouts(UUID cycleId);

    @Query("""
            select new com.example.smarttrainingservice.dto.WorkoutHistoryResponse(
                w.id, c.id, c.cycleNumber, w.weekNumber, w.dayNumber, w.status,
                (select count(e) from WorkoutExercise e where e.workout = w), w.completedAt)
            from Workout w join w.trainingCycle c
            where c.userId = :userId and w.status = :status
            order by w.completedAt desc nulls last, c.cycleNumber desc, w.weekNumber desc, w.dayNumber desc
            """)
    List<WorkoutHistoryResponse> findHistory(UUID userId, WorkoutStatus status, Pageable pageable);
}
