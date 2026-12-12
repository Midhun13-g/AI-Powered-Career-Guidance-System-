package com.careerguidance.repository;

import com.careerguidance.entity.RoadmapPhase;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RoadmapPhaseRepository extends JpaRepository<RoadmapPhase, Long> {
    List<RoadmapPhase> findByPathIdOrderByOrderIndexAsc(String pathId);
}
