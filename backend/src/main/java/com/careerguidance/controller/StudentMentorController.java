package com.careerguidance.controller;

import com.careerguidance.dto.request.ChooseMentorRequest;
import com.careerguidance.dto.response.MentorProfileResponse;
import com.careerguidance.dto.response.MessageResponse;
import com.careerguidance.entity.AccountStatus;
import com.careerguidance.entity.Mentor;
import com.careerguidance.entity.MentorRequest;
import com.careerguidance.entity.MentorStudent;
import com.careerguidance.exception.BadRequestException;
import com.careerguidance.repository.MentorProfileRepository;
import com.careerguidance.repository.MentorRepository;
import com.careerguidance.repository.MentorRequestRepository;
import com.careerguidance.repository.MentorStudentRepository;
import com.careerguidance.repository.UserRepository;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/student/mentor")
@PreAuthorize("hasRole('STUDENT')")
public class StudentMentorController {

    private final UserRepository users;
    private final MentorRepository mentors;
    private final MentorStudentRepository assignments;
    private final MentorProfileRepository profiles;
    private final MentorRequestRepository requests;

    public StudentMentorController(UserRepository users,
                                   MentorRepository mentors,
                                   MentorStudentRepository assignments,
                                   MentorProfileRepository profiles,
                                   MentorRequestRepository requests) {
        this.users = users;
        this.mentors = mentors;
        this.assignments = assignments;
        this.profiles = profiles;
        this.requests = requests;
    }

    @GetMapping
    public List<MentorProfileResponse> available() {
        return profiles.findByVerificationStatus(AccountStatus.VERIFIED).stream().map(p -> {
            var u = p.getUser();
            return new MentorProfileResponse(
                    p.getId(), u.getId(), u.getFirstName() + " " + u.getLastName(), u.getEmail(), u.getPhone(),
                    p.getCompany(), p.getJobTitle(), p.getExperienceYears(), p.getExpertise(), p.getBio(),
                    p.getLinkedinUrl(), p.getGithubUrl(), p.getPortfolioUrl(), p.getVerificationStatus(),
                    u.getActive(), u.getCreatedAt(), p.getVerifiedAt(), List.of());
        }).toList();
    }

    @GetMapping("/requests")
    @Transactional(readOnly = true)
    public StudentMentorStatusResponse myStatus(Authentication auth) {
        var student = users.findByEmail(auth.getName()).orElseThrow();
        List<MentorStudent> activeLinks = assignments.findByStudentId(student.getId());
        AssignedMentorInfo assignedMentor = activeLinks.stream().findFirst().map(link -> {
            var mu = link.getMentor().getUser();
            return new AssignedMentorInfo(
                    link.getMentor().getId(),
                    mu.getEmail(),
                    (mu.getFirstName() + " " + mu.getLastName()).trim()
            );
        }).orElse(null);

        List<StudentRequestStatus> reqList = requests.findByStudentIdOrderByCreatedAtDesc(student.getId()).stream().map(req -> {
            var mentorUser = req.getMentor().getUser();
            boolean isAssigned = assignments.existsByMentorIdAndStudentId(req.getMentor().getId(), student.getId());
            return new StudentRequestStatus(
                    req.getId(),
                    mentorUser.getEmail(),
                    (mentorUser.getFirstName() + " " + mentorUser.getLastName()).trim(),
                    isAssigned ? "ACCEPTED" : req.getStatus(),
                    req.getMessage(),
                    req.getCreatedAt(),
                    req.getRespondedAt()
            );
        }).toList();

        return new StudentMentorStatusResponse(assignedMentor, reqList);
    }

    @PostMapping
    @Transactional
    public ResponseEntity<MessageResponse> requestMentor(@Valid @RequestBody ChooseMentorRequest request, Authentication auth) {
        var student = users.findByEmail(auth.getName()).orElseThrow();

        if (!assignments.findByStudentId(student.getId()).isEmpty()) {
            throw new BadRequestException("You already have an assigned mentor. Remove your current mentor before requesting another.");
        }

        var mentorProfile = profiles.findByUserEmail(request.mentorEmail().trim().toLowerCase())
                .filter(p -> p.getVerificationStatus() == AccountStatus.VERIFIED)
                .orElseThrow(() -> new BadRequestException("No verified mentor exists with that email address."));

        Mentor mentor = mentors.findByUserId(mentorProfile.getUser().getId()).orElseGet(() -> {
            var m = new Mentor();
            m.setUser(mentorProfile.getUser());
            m.setSpecialization(mentorProfile.getExpertise());
            m.setDesignation(mentorProfile.getJobTitle());
            return mentors.save(m);
        });

        if (requests.findFirstByStudentIdAndMentorIdAndStatus(student.getId(), mentor.getId(), "PENDING").isPresent()) {
            throw new BadRequestException("You already have a pending request with this mentor.");
        }

        MentorRequest mentorRequest = new MentorRequest();
        mentorRequest.setStudent(student);
        mentorRequest.setMentor(mentor);
        mentorRequest.setStatus("PENDING");
        mentorRequest.setMessage(request.message());
        mentorRequest.setCreatedAt(LocalDateTime.now());
        requests.save(mentorRequest);

        String mentorName = (mentorProfile.getUser().getFirstName() + " " + mentorProfile.getUser().getLastName()).trim();
        return ResponseEntity.ok(new MessageResponse("Mentorship request sent to " + mentorName + ". Waiting for approval."));
    }

    @DeleteMapping("/requests/{requestId}")
    @Transactional
    public ResponseEntity<MessageResponse> cancelRequest(@PathVariable Long requestId, Authentication auth) {
        var student = users.findByEmail(auth.getName()).orElseThrow();
        MentorRequest req = requests.findById(requestId)
                .filter(r -> r.getStudent().getId().equals(student.getId()))
                .orElseThrow(() -> new BadRequestException("Mentorship request not found."));
        if (!"PENDING".equalsIgnoreCase(req.getStatus())) {
            throw new BadRequestException("Only pending requests can be cancelled.");
        }
        requests.delete(req);
        return ResponseEntity.ok(new MessageResponse("Mentorship request cancelled."));
    }

    @DeleteMapping("/assigned")
    @Transactional
    public ResponseEntity<MessageResponse> removeAssignedMentor(Authentication auth) {
        var student = users.findByEmail(auth.getName()).orElseThrow();
        List<MentorStudent> activeLinks = assignments.findByStudentId(student.getId());
        if (activeLinks.isEmpty()) {
            throw new BadRequestException("No assigned mentor to remove.");
        }
        assignments.deleteAll(activeLinks);

        List<MentorRequest> studentReqs = requests.findByStudentIdOrderByCreatedAtDesc(student.getId());
        for (MentorRequest req : studentReqs) {
            if ("ACCEPTED".equalsIgnoreCase(req.getStatus())) {
                req.setStatus("ENDED");
                requests.save(req);
            }
        }
        return ResponseEntity.ok(new MessageResponse("Current mentor removed. You can now request a new mentor."));
    }

    public record AssignedMentorInfo(Long mentorId, String email, String name) {}

    public record StudentMentorStatusResponse(AssignedMentorInfo assignedMentor, List<StudentRequestStatus> requests) {}

    public record StudentRequestStatus(
            Long id,
            String mentorEmail,
            String mentorName,
            String status,
            String message,
            LocalDateTime createdAt,
            LocalDateTime respondedAt
    ) {}
}
