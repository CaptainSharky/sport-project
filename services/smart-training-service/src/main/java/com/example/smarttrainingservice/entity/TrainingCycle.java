package com.example.smarttrainingservice.entity;

import com.example.smarttrainingservice.entity.util.CycleStatus;
import com.example.smarttrainingservice.exception.TrainingConflictException;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.security.access.AccessDeniedException;

import java.time.Instant;
import java.util.UUID;

@Entity
@Builder
@Table(name = "training_cycles")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TrainingCycle {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "cycle_number", nullable = false)
    private Integer cycleNumber;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private CycleStatus status;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    public void requireOwner(UUID requesterId) {
        if (!userId.equals(requesterId)) {
            throw new AccessDeniedException("Нет доступа к тренировочному циклу");
        }
    }

    public void requireActive() {
        if (status != CycleStatus.ACTIVE) {
            throw new TrainingConflictException("Тренировочный цикл не активен");
        }
    }

    public boolean completeIfReady(long completedWorkouts, Instant now) {
        if (completedWorkouts != 27) {
            return false;
        }
        status = CycleStatus.COMPLETED;
        completedAt = now;
        return true;
    }
}
