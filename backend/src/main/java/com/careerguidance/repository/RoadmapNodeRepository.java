package com.careerguidance.repository;

import com.careerguidance.entity.RoadmapNode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface RoadmapNodeRepository extends JpaRepository<RoadmapNode, String> {
    List<RoadmapNode> findByPathIdOrderByOrderIndexAsc(String pathId);
    List<RoadmapNode> findByParentIdOrderByOrderIndexAsc(String parentId);
    long countByPathId(String pathId);

    @Query("select n.path.id, count(n) from RoadmapNode n where n.nodeType in ('TOPIC', 'SUBTOPIC', 'ALTERNATIVE') group by n.path.id")
    List<Object[]> countTopicsByPath();
}
