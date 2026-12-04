package com.example.smarttrainingservice.entity;

import com.example.smarttrainingservice.entity.util.WorkoutSetStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "workout_sets")
@Getter
@Setter
@NoArgsConstructor
public class WorkoutSet {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "workout_exercise_id", nullable = false)
    private WorkoutExercise workoutExercise;

    @Column(name = "block_number", nullable = false)
    private Integer blockNumber;

    @Column(name = "set_number", nullable = false)
    private Integer setNumber;

    @Column(name = "planned_weight", precision = 8, scale = 2)
    private BigDecimal plannedWeight;

    @Column(name = "planned_weight_text", length = 40)
    private String plannedWeightText;

    @Column(name = "planned_reps")
    private Integer plannedReps;

    @Column(name = "planned_reps_text", length = 40)
    private String plannedRepsText;

    @Column(name = "actual_weight", precision = 8, scale = 2)
    private BigDecimal actualWeight;

    @Column(name = "actual_reps")
    private Integer actualReps;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private WorkoutSetStatus status;

    @Column(name = "completed_at")
    private Instant completedAt;
}
