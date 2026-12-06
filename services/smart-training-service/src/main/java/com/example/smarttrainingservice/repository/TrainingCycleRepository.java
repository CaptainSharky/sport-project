package com.example.smarttrainingservice.repository;

import com.example.smarttrainingservice.entity.TrainingCycle;
import com.example.smarttrainingservice.entity.util.CycleStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TrainingCycleRepository extends JpaRepository<TrainingCycle, UUID> {

    List<TrainingCycle> findByUserIdOrderByCycleNumberDesc(UUID userId);

    boolean existsByUserIdAndStatus(UUID userId, CycleStatus status0);

    Optional<TrainingCycle> findByUserIdAndStatus(UUID userId, CycleStatus status);

    Optional<TrainingCycle> findFirstByUserIdAndStatusOrderByCycleNumberDesc(UUID userId, CycleStatus status);

    // Состояние цикла, результаты и настройки меняются под одной блокировкой пользователя.
    @Query(value = "select count(*) from pg_advisory_xact_lock(hashtextextended(cast(:userId as text), 0))",
            nativeQuery = true)
    long lockUser(UUID userId);
}
