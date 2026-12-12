package com.careerguidance.repository;

import com.careerguidance.entity.StudentNodeProgress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface StudentNodeProgressRepository extends JpaRepository<StudentNodeProgress, Long> {
    List<StudentNodeProgress> findByStudentIdAndNodePathId(Long studentId, String pathId);
    Optional<StudentNodeProgress> findByStudentIdAndNodeId(Long studentId, String nodeId);

    @Query("select p.node.path.id, count(p) from StudentNodeProgress p "
            + "where p.student.id = :studentId and p.status = 'COMPLETED' "
            + "and p.node.nodeType in ('TOPIC', 'SUBTOPIC', 'ALTERNATIVE') "
            + "group by p.node.path.id")
    List<Object[]> countCompletedTopicsByPath(@Param("studentId") Long studentId);
}
