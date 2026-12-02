package com.careerguidance.controller;

import com.careerguidance.dto.request.AssessmentAnswerRequest;
import com.careerguidance.dto.request.AssessmentSubmitRequest;
import com.careerguidance.dto.response.AssessmentAnswerResponse;
import com.careerguidance.dto.response.AssessmentCategoryResponse;
import com.careerguidance.dto.response.AssessmentQuestionsByCategoryResponse;
import com.careerguidance.dto.response.AssessmentResultResponse;
import com.careerguidance.dto.response.AssessmentSessionResponse;
import com.careerguidance.dto.response.PublishedAssessmentResponse;
import com.careerguidance.dto.response.PublishedAssessmentDetailsResponse;
import com.careerguidance.constant.AnalysisStatus;
import com.careerguidance.constant.AttemptStatus;
import com.careerguidance.constant.AssessmentStatus;
import com.careerguidance.dto.response.AssessmentRecommendationResponse;
import com.careerguidance.entity.AiCareerAnalysis;
import com.careerguidance.repository.AiCareerAnalysisRepository;
import com.careerguidance.repository.AssessmentAttemptRepository;
import com.careerguidance.repository.AssessmentRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.careerguidance.security.UserDetailsImpl;
import com.careerguidance.service.AssessmentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/api/assessment")
@Tag(name = "Skills & Interest Assessment", description = "Assessment sessions, answers, scoring, and reports")
@SecurityRequirement(name = "bearerAuth")
public class AssessmentController {
    private final AssessmentService assessmentService;
    private final AssessmentRepository assessments;
    private final AiCareerAnalysisRepository analysisRepository;
    private final AssessmentAttemptRepository attemptRepository;
    private final ObjectMapper objectMapper;

    public AssessmentController(AssessmentService assessmentService, AssessmentRepository assessments,
                                AiCareerAnalysisRepository analysisRepository, AssessmentAttemptRepository attemptRepository,
                                ObjectMapper objectMapper) {
        this.assessmentService = assessmentService;
        this.assessments = assessments;
        this.analysisRepository = analysisRepository;
        this.attemptRepository = attemptRepository;
        this.objectMapper = objectMapper;
    }

    @GetMapping("/published")
    @Operation(summary = "Get assessments published for students")
    public ResponseEntity<List<PublishedAssessmentResponse>> getPublishedAssessments() {
        return ResponseEntity.ok(assessments.findByStatusOrderByCreatedAtDesc(AssessmentStatus.PUBLISHED)
                .stream().map(PublishedAssessmentResponse::from).toList());
    }

    /**
     * Assessments matched to the student's latest completed AI resume analysis:
     * gap skills (and resume skills) are keyword-matched against each published
     * assessment's title/description/category, ranked HIGH > MEDIUM > LOW, then name.
     */
    @GetMapping("/recommended")
    @PreAuthorize("hasRole('STUDENT')")
    @Transactional(readOnly = true)
    @Operation(summary = "Assessments matched to the student's latest resume-analysis skill gaps")
    public ResponseEntity<List<AssessmentRecommendationResponse>> getRecommendedAssessments(
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        var analysis = analysisRepository.findByUserIdOrderByCreatedAtDesc(userDetails.getId()).stream()
                .filter(item -> item.getStatus() == AnalysisStatus.COMPLETED)
                .filter(item -> item.getSkillGaps() != null && !item.getSkillGaps().isBlank())
                .findFirst()
                .orElse(null);
        if (analysis == null) {
            return ResponseEntity.ok(List.of());
        }

        record Gap(String skill, String priority) {}
        List<Gap> gaps = new ArrayList<>();
        try {
            JsonNode gapsNode = objectMapper.readTree(analysis.getSkillGaps());
            if (gapsNode.isArray()) {
                for (JsonNode node : gapsNode) {
                    String skill = node.has("skill") && !node.get("skill").isNull()
                            ? node.get("skill").asText("") : (node.isTextual() ? node.asText("") : "");
                    String priority = node.has("priority") && !node.get("priority").isNull()
                            ? node.get("priority").asText("") : "";
                    if (!skill.isBlank()) gaps.add(new Gap(skill, priority.toUpperCase()));
                }
            }
        } catch (Exception ignored) {
            // Unparseable skill_gaps JSON: fall through with an empty gap list.
        }

        Set<String> knownSkills = new HashSet<>();
        try {
            if (analysis.getResumeData() != null && !analysis.getResumeData().isBlank()) {
                JsonNode resumeNode = objectMapper.readTree(analysis.getResumeData());
                JsonNode skillsNode = resumeNode.has("skills") ? resumeNode.get("skills") : null;
                if (skillsNode == null && resumeNode.has("resume_data")) {
                    JsonNode inner = resumeNode.get("resume_data");
                    if (inner.has("skills")) skillsNode = inner.get("skills");
                }
                List<String> flat = new ArrayList<>();
                if (skillsNode != null) {
                    if (skillsNode.isArray()) skillsNode.forEach(n -> flat.add(n.asText("")));
                    else if (skillsNode.isObject()) skillsNode.fields().forEachRemaining(e -> {
                        if (e.getValue().isArray()) e.getValue().forEach(n -> flat.add(n.asText("")));
                        else flat.add(e.getValue().asText(""));
                    });
                }
                flat.stream().filter(s -> !s.isBlank()).forEach(s -> knownSkills.add(s.toLowerCase()));
            }
        } catch (Exception ignored) {
            // Resume JSON is only an enrichment; matching still works without it.
        }

        Set<String> alreadyTakenIds = attemptRepository.findByStudentIdOrderByStartedAtDesc(userDetails.getId()).stream()
                .filter(att -> att.getStatus() == AttemptStatus.SUBMITTED)
                .map(att -> String.valueOf(att.getAssessment().getId()))
                .collect(Collectors.toSet());

        List<AssessmentRecommendationResponse> recommendations = new ArrayList<>();
        Set<Long> seen = new HashSet<>();
        for (var assessment : assessments.findByStatusOrderByCreatedAtDesc(AssessmentStatus.PUBLISHED)) {
            if (!seen.add(assessment.getId())) continue;
            String haystack = (assessment.getTitle() + " " + assessment.getCategory() + " "
                    + (assessment.getDescription() == null ? "" : assessment.getDescription())).toLowerCase();
            String matchedSkill = null;
            String matchedPriority = "LOW";
            for (Gap gap : gaps) {
                String skill = gap.skill().toLowerCase();
                String[] tokens = skill.split("[^a-z0-9#.+]+");
                boolean hit = !skill.isBlank() && containsWord(haystack, skill);
                if (!hit && tokens.length > 1) {
                    for (String token : tokens) {
                        if (token.length() >= 4 && containsWord(haystack, token)) { hit = true; break; }
                    }
                }
                if (hit) {
                    matchedSkill = gap.skill();
                    matchedPriority = gap.priority();
                    break;
                }
            }
            // Also surface assessments covering skills the resume already shows —
            // useful for proving strengths, ranked below gap matches.
            if (matchedSkill == null) {
                for (String known : knownSkills) {
                    if (containsWord(haystack, known)) { matchedSkill = known; matchedPriority = "LOW"; break; }
                }
            }
            if (matchedSkill == null) continue;
            recommendations.add(AssessmentRecommendationResponse.from(assessment, matchedSkill, matchedPriority,
                    alreadyTakenIds.contains(String.valueOf(assessment.getId()))));
        }
        recommendations.sort(Comparator
                .comparing((AssessmentRecommendationResponse r) -> priorityWeight(r.priority()))
                .thenComparing(AssessmentRecommendationResponse::title, String.CASE_INSENSITIVE_ORDER));
        return ResponseEntity.ok(recommendations);
    }

    /** Common assessments every student should take, regardless of skill gaps. */
    @GetMapping("/common")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Common assessments recommended for every student")
    public ResponseEntity<List<PublishedAssessmentResponse>> getCommonAssessments() {
        List<String> commonCategories = List.of("Aptitude", "Communication", "Personality", "Computer Science");
        return ResponseEntity.ok(assessments.findByStatusOrderByCreatedAtDesc(AssessmentStatus.PUBLISHED).stream()
                .filter(item -> commonCategories.stream().anyMatch(cat ->
                        item.getCategory() != null && cat.equalsIgnoreCase(item.getCategory().trim())))
                .map(PublishedAssessmentResponse::from)
                .toList());
    }

    /** Whole-word containment so "java" does not match inside "javascript". */
    private static boolean containsWord(String haystack, String needle) {
        if (needle == null || needle.isBlank()) return false;
        String quoted = java.util.regex.Pattern.quote(needle);
        return haystack.matches("(?s).*([^a-z0-9]|^)" + quoted + "([^a-z0-9]|$).*");
    }

    private static int priorityWeight(String priority) {
        return switch (priority == null ? "" : priority) {
            case "HIGH" -> 0;
            case "MEDIUM" -> 1;
            case "LOW" -> 2;
            default -> 3;
        };
    }

    @GetMapping("/published/{assessmentId}")
    @Operation(summary = "Get a published assessment and its student-safe questions")
    @Transactional(readOnly = true)
    public ResponseEntity<PublishedAssessmentDetailsResponse> getPublishedAssessment(@PathVariable Long assessmentId) {
        var assessment = assessments.findById(assessmentId)
                .filter(item -> item.getStatus() == AssessmentStatus.PUBLISHED)
                .orElseThrow(() -> new com.careerguidance.exception.ResourceNotFoundException("Published assessment not found"));
        return ResponseEntity.ok(PublishedAssessmentDetailsResponse.from(assessment));
    }

    @GetMapping("/categories")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Get assessment categories")
    public ResponseEntity<List<AssessmentCategoryResponse>> getCategories() {
        return ResponseEntity.ok(assessmentService.getCategories());
    }

    @GetMapping("/questions")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Get active assessment questions grouped by category")
    public ResponseEntity<List<AssessmentQuestionsByCategoryResponse>> getQuestions() {
        return ResponseEntity.ok(assessmentService.getQuestions());
    }

    @PostMapping("/start")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Start a new assessment session")
    public ResponseEntity<AssessmentSessionResponse> startAssessment(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(assessmentService.startAssessment(userDetails.getId()));
    }

    @PostMapping("/save-answer")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Save one assessment answer")
    public ResponseEntity<AssessmentAnswerResponse> saveAnswer(@AuthenticationPrincipal UserDetailsImpl userDetails,
                                                               @Valid @RequestBody AssessmentAnswerRequest request) {
        return ResponseEntity.ok(assessmentService.saveAnswer(userDetails.getId(), request));
    }

    @PutMapping("/update-answer/{answerId}")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Update a previously saved assessment answer")
    public ResponseEntity<AssessmentAnswerResponse> updateAnswer(@AuthenticationPrincipal UserDetailsImpl userDetails,
                                                                 @PathVariable Long answerId,
                                                                 @Valid @RequestBody AssessmentAnswerRequest request) {
        return ResponseEntity.ok(assessmentService.updateAnswer(userDetails.getId(), answerId, request));
    }

    @PostMapping("/submit")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Submit an assessment and calculate scores")
    public ResponseEntity<AssessmentResultResponse> submitAssessment(@AuthenticationPrincipal UserDetailsImpl userDetails,
                                                                     @Valid @RequestBody AssessmentSubmitRequest request) {
        return ResponseEntity.ok(assessmentService.submitAssessment(userDetails.getId(), request.getSessionId()));
    }

    @GetMapping("/result/{sessionId}")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Get an assessment result report")
    public ResponseEntity<AssessmentResultResponse> getResult(@AuthenticationPrincipal UserDetailsImpl userDetails,
                                                              @PathVariable Long sessionId) {
        return ResponseEntity.ok(assessmentService.getResult(userDetails.getId(), sessionId));
    }

    @GetMapping("/history")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Get previous submitted assessments for the authenticated student")
    public ResponseEntity<List<AssessmentResultResponse>> getHistory(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(assessmentService.getHistory(userDetails.getId()));
    }
}
