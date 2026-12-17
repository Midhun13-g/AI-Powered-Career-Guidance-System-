package com.careerguidance.controller;

import com.careerguidance.dto.response.MentorDashboardResponse;
import com.careerguidance.dto.response.MessageResponse;
import com.careerguidance.entity.Mentor;
import com.careerguidance.entity.MentorRequest;
import com.careerguidance.entity.MentorStudent;
import com.careerguidance.entity.Resume;
import com.careerguidance.entity.StudentProfile;
import com.careerguidance.exception.BadRequestException;
import com.careerguidance.repository.MentorRepository;
import com.careerguidance.repository.MentorRequestRepository;
import com.careerguidance.repository.MentorStudentRepository;
import com.careerguidance.repository.ResumeRepository;
import com.careerguidance.repository.StudentProfileRepository;
import com.careerguidance.repository.UserRepository;
import com.careerguidance.service.MentorReviewService;
import com.careerguidance.service.ResumeService;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/mentor")
public class MentorDashboardController {

    private final MentorReviewService service;
    private final UserRepository users;
    private final MentorRepository mentors;
    private final MentorRequestRepository requests;
    private final MentorStudentRepository assignments;
    private final StudentProfileRepository studentProfiles;
    private final ResumeRepository resumes;
    private final ResumeService resumeService;

    public MentorDashboardController(MentorReviewService service,
                                     UserRepository users,
                                     MentorRepository mentors,
                                     MentorRequestRepository requests,
                                     MentorStudentRepository assignments,
                                     StudentProfileRepository studentProfiles,
                                     ResumeRepository resumes,
                                     ResumeService resumeService) {
        this.service = service;
        this.users = users;
        this.mentors = mentors;
        this.requests = requests;
        this.assignments = assignments;
        this.studentProfiles = studentProfiles;
        this.resumes = resumes;
        this.resumeService = resumeService;
    }

    @GetMapping("/dashboard")
    @PreAuthorize("hasRole('MENTOR')")
    public MentorDashboardResponse dashboard(Authentication a) {
        return service.dashboard(a);
    }

    @GetMapping("/requests")
    @PreAuthorize("hasRole('MENTOR')")
    @Transactional(readOnly = true)
    public List<MentorRequestView> listRequests(Authentication auth) {
        var mentorUser = users.findByEmail(auth.getName()).orElseThrow();
        Mentor mentor = mentors.findByUserId(mentorUser.getId()).orElse(null);
        if (mentor == null) {
            return List.of();
        }
        return requests.findByMentorIdOrderByCreatedAtDesc(mentor.getId()).stream().map(req -> {
            var student = req.getStudent();
            StudentProfile profile = studentProfiles.findByUserId(student.getId()).orElse(null);
            Resume latestResume = resumes.findFirstByUserIdOrderByUploadTimeDesc(student.getId()).orElse(null);
            return new MentorRequestView(
                    req.getId(),
                    req.getStatus(),
                    req.getMessage(),
                    req.getCreatedAt(),
                    req.getRespondedAt(),
                    student.getId(),
                    (student.getFirstName() + " " + student.getLastName()).trim(),
                    student.getEmail(),
                    student.getPhone(),
                    profile != null ? profile.getCollegeName() : null,
                    profile != null ? profile.getDegree() : null,
                    profile != null ? profile.getYearOfStudy() : null,
                    profile != null ? profile.getCgpa() : null,
                    profile != null ? profile.getCareerGoal() : null,
                    profile != null ? profile.getSkills() : List.of(),
                    profile != null ? profile.getBio() : null,
                    profile != null ? profile.getLinkedinUrl() : null,
                    profile != null ? profile.getGithubUrl() : null,
                    profile != null ? profile.getPortfolioUrl() : null,
                    latestResume != null ? latestResume.getId() : null,
                    latestResume != null ? latestResume.getOriginalFileName() : null,
                    latestResume != null ? latestResume.getUploadTime() : null
            );
        }).toList();
    }

    @PostMapping("/requests/{requestId}/accept")
    @PreAuthorize("hasRole('MENTOR')")
    @Transactional
    public ResponseEntity<MessageResponse> acceptRequest(@PathVariable Long requestId, Authentication auth) {
        var mentorUser = users.findByEmail(auth.getName()).orElseThrow();
        Mentor mentor = mentors.findByUserId(mentorUser.getId())
                .orElseThrow(() -> new BadRequestException("Mentor profile not initialized."));
        MentorRequest req = requests.findById(requestId)
                .filter(r -> r.getMentor().getId().equals(mentor.getId()))
                .orElseThrow(() -> new BadRequestException("Mentorship request not found."));

        req.setStatus("ACCEPTED");
        req.setRespondedAt(LocalDateTime.now());
        requests.save(req);

        if (!assignments.existsByMentorIdAndStudentId(mentor.getId(), req.getStudent().getId())) {
            MentorStudent link = new MentorStudent();
            link.setMentor(mentor);
            link.setStudent(req.getStudent());
            assignments.save(link);
        }
        return ResponseEntity.ok(new MessageResponse("Student request accepted and assigned."));
    }

    @PostMapping("/requests/{requestId}/decline")
    @PreAuthorize("hasRole('MENTOR')")
    @Transactional
    public ResponseEntity<MessageResponse> declineRequest(@PathVariable Long requestId, Authentication auth) {
        var mentorUser = users.findByEmail(auth.getName()).orElseThrow();
        Mentor mentor = mentors.findByUserId(mentorUser.getId())
                .orElseThrow(() -> new BadRequestException("Mentor profile not initialized."));
        MentorRequest req = requests.findById(requestId)
                .filter(r -> r.getMentor().getId().equals(mentor.getId()))
                .orElseThrow(() -> new BadRequestException("Mentorship request not found."));

        req.setStatus("DECLINED");
        req.setRespondedAt(LocalDateTime.now());
        requests.save(req);
        return ResponseEntity.ok(new MessageResponse("Mentorship request declined."));
    }

    @GetMapping("/students/{studentId}/resume/{resumeId}/download")
    @PreAuthorize("hasRole('MENTOR')")
    @Transactional(readOnly = true)
    public ResponseEntity<Resource> downloadStudentResume(@PathVariable Long studentId,
                                                          @PathVariable Long resumeId,
                                                          Authentication auth) {
        var mentorUser = users.findByEmail(auth.getName()).orElseThrow();
        Mentor mentor = mentors.findByUserId(mentorUser.getId())
                .orElseThrow(() -> new BadRequestException("Mentor profile not initialized."));

        boolean allowed = assignments.existsByMentorIdAndStudentId(mentor.getId(), studentId)
                || requests.existsByMentorIdAndStudentId(mentor.getId(), studentId);
        if (!allowed) {
            throw new BadRequestException("You do not have access to this student's resume.");
        }

        Resource resource = resumeService.downloadResume(studentId, resumeId);
        ContentDisposition disposition = ContentDisposition.attachment()
                .filename(resource.getFilename() == null ? "student-resume" : resource.getFilename())
                .build();
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(resource);
    }

    public record MentorRequestView(
            Long id,
            String status,
            String message,
            LocalDateTime createdAt,
            LocalDateTime respondedAt,
            Long studentId,
            String studentName,
            String studentEmail,
            String studentPhone,
            String collegeName,
            String degree,
            String yearOfStudy,
            Double cgpa,
            String careerGoal,
            List<String> skills,
            String bio,
            String linkedinUrl,
            String githubUrl,
            String portfolioUrl,
            Long resumeId,
            String resumeFileName,
            LocalDateTime resumeUploadedAt
    ) {}
}
