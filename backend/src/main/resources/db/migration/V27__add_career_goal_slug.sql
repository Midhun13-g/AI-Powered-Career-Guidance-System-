-- Store the fixed roadmap slug alongside the student's human-readable career_goal.
ALTER TABLE student_profiles
    ADD COLUMN IF NOT EXISTS career_goal_slug VARCHAR(80);
