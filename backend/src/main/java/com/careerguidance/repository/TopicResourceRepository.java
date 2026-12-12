package com.careerguidance.repository;

import com.careerguidance.entity.TopicResource;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TopicResourceRepository extends JpaRepository<TopicResource, Long> {
    List<TopicResource> findByNodeId(String nodeId);
    List<TopicResource> findByNodePathId(String pathId);
    long countByNodeId(String nodeId);
}
