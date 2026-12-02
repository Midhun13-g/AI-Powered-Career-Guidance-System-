package com.careerguidance.controller;

import com.careerguidance.dto.response.MentorStudentMonitoringResponse;
import com.careerguidance.service.MentorAssessmentMonitorService;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/mentor/monitoring")
@PreAuthorize("hasRole('MENTOR')")
public class MentorAssessmentMonitorController {

    private final MentorAssessmentMonitorService service;

    public MentorAssessmentMonitorController(MentorAssessmentMonitorService service) {
        this.service = service;
    }

    /** Per-student assessment activity for every student assigned to this mentor. */
    @GetMapping("/assessments")
    public List<MentorStudentMonitoringResponse> overview(Authentication auth) {
        return service.overview(auth);
    }

    /** Full attempt history for one assigned student. */
    @GetMapping("/students/{id}/attempts")
    public List<MentorAssessmentMonitorService.AttemptSummary> studentAttempts(Authentication auth,
            @PathVariable Long id) {
        return service.studentAttempts(auth, id);
    }
}
