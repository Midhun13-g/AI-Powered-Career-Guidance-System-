package com.careerguidance.dto.response;

import java.util.List;

/** Per-student assessment monitoring rollup for the assigned mentor. */
public record MentorStudentMonitoringResponse(
        Long studentId,
        String studentName,
        String studentEmail,
        Long totalAttempts,
        Long completedAttempts,
        Long inProgressAttempts,
        Double averagePercentage,
        Double bestPercentage,
        List<LatestAttempt> latestAttempts) {

    public record LatestAttempt(
            Long attemptId,
            Long assessmentId,
            String assessmentTitle,
            String difficulty,
            Integer attemptNumber,
            String status,
            Double percentage,
            String submittedAt) {}
}
