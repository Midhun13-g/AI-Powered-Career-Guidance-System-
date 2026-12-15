package com.careerguidance.dto.roadmap;

import java.util.List;
import java.util.Map;

/**
 * View models for the roadmap visualisation. Kept as nested records so the
 * shape of the canvas payload is easy to read in one place.
 */
public final class RoadmapDtos {

    private RoadmapDtos() {
    }

    public record Phase(String id, String name, int orderIndex) {
    }

    public record Node(
            String id,
            String parentId,
            String title,
            String nodeType,
            String phaseId,
            String phaseName,
            String marker,
            int x,
            int y,
            int width,
            int height,
            int orderIndex,
            List<String> skills,
            String sourceTopicId,
            String sourceFile,
            String externalUrl,
            String status,
            boolean locked,
            boolean recommended,
            boolean mastered,
            int resourceCount,
            int childCount
    ) {
    }

    public record Edge(String id, String source, String target, String type) {
    }

    public record Resource(
            String title,
            String provider,
            String url,
            String resourceType,
            String pricingType,
            String verificationStatus
    ) {
    }

    public record Assessment(Long id, String title, String category, String difficulty,
                             Integer totalQuestions, String status) {
    }

    public record Prerequisite(String id, String title, String status) {
    }

    public record Subtopic(String id, String title, String nodeType) {
    }

    public record Personalization(
            List<String> knownSkills,
            List<String> missingSkills,
            String targetRole,
            boolean hasAnalysis,
            int masteredNodes,
            int recommendedNodes
    ) {
    }

    public record Summary(
            String id,
            String name,
            String category,
            String roadmapType,
            String description,
            String roadmapUrl,
            int topicCount,
            boolean hasGraph,
            int completedTopics,
            int totalTopics,
            double completionPercent
    ) {
    }

    public record Graph(
            Summary path,
            List<Phase> phases,
            List<Node> nodes,
            List<Edge> edges,
            Map<String, String> progress,
            Personalization personalization
    ) {
    }

    public record Detail(
            Node node,
            String description,
            String descriptionNote,
            List<String> suggestedFocus,
            List<Subtopic> subtopics,
            List<Prerequisite> prerequisites,
            List<Resource> resources,
            List<Assessment> assessments,
            Personalization personalization,
            String roadmapUrl,
            String masterySource
    ) {
    }

    public record ProgressUpdate(String nodeId, String status, String masterySource, double completionPercent) {
    }

    public record ValidationResult(boolean validated, String message, ProgressUpdate progress) {
    }

    public record CareerGoal(
            String goalSlug,
            String goalName,
            String category,
            String roadmapType,
            String roadmapUrl,
            boolean hasGraph
    ) {
    }

    public record GoalCourse(
            String nodeId,
            String topicTitle,
            String phaseName,
            String title,
            String provider,
            String url,
            String resourceType,
            String pricingType
    ) {
    }

    public record GoalCoursesResponse(
            CareerGoal goal,
            List<GoalCourse> courses
    ) {
    }
}
