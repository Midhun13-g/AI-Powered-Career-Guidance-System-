package com.careerguidance.repository;

import com.careerguidance.entity.RoadmapEdge;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RoadmapEdgeRepository extends JpaRepository<RoadmapEdge, String> {
    List<RoadmapEdge> findByPathId(String pathId);
}
