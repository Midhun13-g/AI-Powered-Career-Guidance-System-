package com.careerguidance.service;

import com.careerguidance.constant.AttemptStatus;
import com.careerguidance.dto.response.MentorStudentMonitoringResponse;
import com.careerguidance.entity.AssessmentAttempt;
import com.careerguidance.entity.Mentor;
import com.careerguidance.entity.User;
import com.careerguidance.repository.AssessmentAttemptRepository;
import com.careerguidance.repository.MentorStudentRepository;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Monitors assessment activity for the students assigned to the requesting mentor. */
@Service
@Transactional(readOnly = true)
public class MentorAssessmentMonitorService {

    public record AttemptSummary(Long id, Long assessmentId, String assessmentTitle, String difficulty,
            Integer attemptNumber, String status, Double percentage, Integer correctAnswers,
            Integer wrongAnswers, Integer skippedAnswers, String startedAt, String submittedAt,
            Integer timeTakenSecs) {
        static AttemptSummary from(AssessmentAttempt a) {
            return new AttemptSummary(a.getId(), a.getAssessment().getId(), a.getAssessment().getTitle(),
                    a.getAssessment().getDifficulty(), a.getAttemptNumber(), a.getStatus().name(),
                    a.getPercentage(), a.getCorrectAnswers(), a.getWrongAnswers(), a.getSkippedAnswers(),
                    a.getStartedAt() == null ? null : a.getStartedAt().toString(),
                    a.getSubmittedAt() == null ? null : a.getSubmittedAt().toString(),
                    a.getTimeTakenSecs());
        }
    }

    private final MentorAccessService access;
    private final MentorStudentRepository assignments;
    private final AssessmentAttemptRepository attempts;

    public MentorAssessmentMonitorService(MentorAccessService access, MentorStudentRepository assignments,
            AssessmentAttemptRepository attempts) {
        this.access = access;
        this.assignments = assignments;
        this.attempts = attempts;
    }

    /** Per-student rollup of assessment activity for every student assigned to this mentor. */
    public List<MentorStudentMonitoringResponse> overview(Authentication auth) {
        Mentor mentor = access.current(auth);
        return assignments.findByMentorId(mentor.getId()).stream()
                .map(link -> build(link.getStudent()))
                .toList();
    }

    /** All assessment attempts (newest first) made by one assigned student. */
    public List<AttemptSummary> studentAttempts(Authentication auth, Long studentId) {
        Mentor mentor = access.current(auth);
        access.assigned(mentor, studentId);
        return attempts.findByStudentIdOrderByStartedAtDesc(studentId).stream()
                .map(AttemptSummary::from)
                .toList();
    }

    private MentorStudentMonitoringResponse build(User student) {
        List<AssessmentAttempt> rows = attempts.findByStudentIdOrderByStartedAtDesc(student.getId());
        long completed = rows.stream().filter(a -> a.getStatus() == AttemptStatus.SUBMITTED).count();
        long inProgress = rows.stream().filter(a -> a.getStatus() == AttemptStatus.IN_PROGRESS).count();
        List<Double> scored = rows.stream()
                .filter(a -> a.getStatus() == AttemptStatus.SUBMITTED)
                .map(AssessmentAttempt::getPercentage)
                .filter(p -> p != null)
                .toList();
        Double average = scored.isEmpty() ? null
                : scored.stream().mapToDouble(Double::doubleValue).average().getAsDouble();
        Double best = scored.isEmpty() ? null : scored.stream().max(Double::compare).get();
        String name = (student.getFirstName() + " "
                + (student.getLastName() == null ? "" : student.getLastName())).trim();
        List<MentorStudentMonitoringResponse.LatestAttempt> latest = rows.stream()
                .limit(5)
                .map(a -> new MentorStudentMonitoringResponse.LatestAttempt(a.getId(),
                        a.getAssessment().getId(), a.getAssessment().getTitle(),
                        a.getAssessment().getDifficulty(), a.getAttemptNumber(), a.getStatus().name(),
                        a.getPercentage(), a.getSubmittedAt() == null ? null : a.getSubmittedAt().toString()))
                .toList();
        return new MentorStudentMonitoringResponse(student.getId(), name, student.getEmail(),
                (long) rows.size(), completed, inProgress, average, best, latest);
    }
}
