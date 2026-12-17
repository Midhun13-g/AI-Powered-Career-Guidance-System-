package com.careerguidance.repository;

import com.careerguidance.entity.MentorRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MentorRequestRepository extends JpaRepository<MentorRequest, Long> {
    List<MentorRequest> findByMentorIdOrderByCreatedAtDesc(Long mentorId);
    List<MentorRequest> findByStudentIdOrderByCreatedAtDesc(Long studentId);
    Optional<MentorRequest> findFirstByStudentIdAndMentorIdAndStatus(Long studentId, Long mentorId, String status);
    boolean existsByMentorIdAndStudentId(Long mentorId, Long studentId);
}
