-- V23: Track which recommended courses the user has completed, per analysis.
-- Stores a JSON map of { courseKey: true } alongside the existing roadmap progress column.
ALTER TABLE ai_career_analysis
    ADD COLUMN IF NOT EXISTS completed_courses TEXT;
