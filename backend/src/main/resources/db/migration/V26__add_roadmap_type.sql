-- Distinguish Role-based roadmaps (e.g. Frontend, Backend, DevOps) from Skill-based roadmaps (e.g. React, Python, Docker).
ALTER TABLE career_paths
    ADD COLUMN IF NOT EXISTS roadmap_type VARCHAR(20) NOT NULL DEFAULT 'SKILL';
