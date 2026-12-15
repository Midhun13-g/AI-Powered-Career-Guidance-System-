package com.careerguidance.controller;

import com.careerguidance.dto.roadmap.RoadmapDtos;
import com.careerguidance.security.UserDetailsImpl;
import com.careerguidance.service.RoadmapService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Interactive roadmap API. The graph is served from PostgreSQL; the React
 * canvas never hardcodes nodes or edges.
 */
@RestController
@RequestMapping("/api/roadmaps")
public class RoadmapController {

    private final RoadmapService roadmapService;

    public RoadmapController(RoadmapService roadmapService) {
        this.roadmapService = roadmapService;
    }

    @GetMapping
    public ResponseEntity<List<RoadmapDtos.Summary>> list(
            @AuthenticationPrincipal UserDetailsImpl userDetails,
            @RequestParam(required = false) String type) {
        return ResponseEntity.ok(roadmapService.listPaths(userDetails.getId(), type));
    }

    @GetMapping("/{slug}")
    public ResponseEntity<RoadmapDtos.Graph> graph(@AuthenticationPrincipal UserDetailsImpl userDetails,
                                                   @PathVariable String slug) {
        return ResponseEntity.ok(roadmapService.getGraph(userDetails.getId(), slug));
    }

    @GetMapping("/nodes/{nodeId}")
    public ResponseEntity<RoadmapDtos.Detail> node(@AuthenticationPrincipal UserDetailsImpl userDetails,
                                                   @PathVariable String nodeId) {
        return ResponseEntity.ok(roadmapService.getNodeDetail(userDetails.getId(), nodeId));
    }

    @PutMapping("/nodes/{nodeId}/progress")
    public ResponseEntity<RoadmapDtos.ProgressUpdate> updateProgress(
            @AuthenticationPrincipal UserDetailsImpl userDetails,
            @PathVariable String nodeId,
            @RequestBody ProgressRequest request) {
        return ResponseEntity.ok(roadmapService.updateProgress(userDetails.getId(), nodeId, request.status()));
    }

    @PostMapping("/nodes/{nodeId}/validate")
    public ResponseEntity<RoadmapDtos.ValidationResult> validateMastery(
            @AuthenticationPrincipal UserDetailsImpl userDetails,
            @PathVariable String nodeId) {
        return ResponseEntity.ok(roadmapService.validateMastery(userDetails.getId(), nodeId));
    }

    @GetMapping("/goal")
    public ResponseEntity<RoadmapDtos.CareerGoal> getGoal(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(roadmapService.getCareerGoal(userDetails.getId()));
    }

    @PutMapping("/goal")
    public ResponseEntity<RoadmapDtos.CareerGoal> setGoal(
            @AuthenticationPrincipal UserDetailsImpl userDetails,
            @RequestBody GoalRequest request) {
        return ResponseEntity.ok(roadmapService.setCareerGoal(userDetails.getId(), request.goalSlug(), request.goalName()));
    }

    @GetMapping("/goal/courses")
    public ResponseEntity<RoadmapDtos.GoalCoursesResponse> goalCourses(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(roadmapService.getGoalCourses(userDetails.getId()));
    }

    public record ProgressRequest(String status) {
    }

    public record GoalRequest(String goalSlug, String goalName) {
    }
}
