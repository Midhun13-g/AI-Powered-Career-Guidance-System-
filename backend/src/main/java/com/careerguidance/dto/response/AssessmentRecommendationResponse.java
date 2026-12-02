package com.careerguidance.dto.response;

import com.careerguidance.entity.Assessment;

/**
 * A published assessment recommended to a student because it covers a skill
 * gap (or an existing skill) found in their latest AI resume analysis.
 */
public record AssessmentRecommendationResponse(
        Long id, String title, String description, String category, String difficulty,
        Integer durationMinutes, Integer totalQuestions, Integer maximumAttempts,
        Double passingPercentage, String instructions,
        String matchedSkill, String priority, String reason, boolean alreadyTaken
) {
    public static AssessmentRecommendationResponse from(Assessment assessment, String matchedSkill,
                                                        String priority, boolean alreadyTaken) {
        boolean isGap = priority != null && (priority.equals("HIGH") || priority.equals("MEDIUM") || priority.equals("LOW"));
        String reason = isGap
                ? "Covers " + matchedSkill + " — flagged as a " + priority.toLowerCase() + "-priority gap in your resume analysis"
                : "Matches the " + matchedSkill + " skill on your resume — prove your strength";
        return new AssessmentRecommendationResponse(assessment.getId(), assessment.getTitle(),
                assessment.getDescription(), assessment.getCategory(), assessment.getDifficulty(),
                assessment.getDurationMinutes(), assessment.getTotalQuestions(), assessment.getMaximumAttempts(),
                assessment.getPassingPercentage(), assessment.getInstructions(),
                matchedSkill, priority, reason, alreadyTaken);
    }
}
