-- Interactive, role-based roadmaps.
--
-- These tables were initially created by Hibernate (ddl-auto: update), which is
-- this project's convention for feature tables. This migration makes the schema
-- reproducible on a fresh database and adds the indexes the catalogue queries
-- need (counts by path, children by parent, resources by node).
--
-- Community roadmap content is not stored; rows reference source identifiers and
-- original URLs only.

CREATE TABLE IF NOT EXISTS career_paths (
    id VARCHAR(80) PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    category VARCHAR(80),
    description TEXT,
    roadmap_url VARCHAR(255),
    source_repository VARCHAR(255),
    source_commit VARCHAR(64),
    topic_count INTEGER NOT NULL DEFAULT 0,
    has_graph BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS roadmap_phases (
    id BIGSERIAL PRIMARY KEY,
    path_id VARCHAR(80) NOT NULL REFERENCES career_paths (id) ON DELETE CASCADE,
    phase_key VARCHAR(80) NOT NULL,
    name VARCHAR(160) NOT NULL,
    order_index INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS roadmap_nodes (
    id VARCHAR(140) PRIMARY KEY,
    path_id VARCHAR(80) NOT NULL REFERENCES career_paths (id) ON DELETE CASCADE,
    phase_id BIGINT REFERENCES roadmap_phases (id) ON DELETE SET NULL,
    parent_id VARCHAR(140) REFERENCES roadmap_nodes (id) ON DELETE CASCADE,
    title VARCHAR(300) NOT NULL,
    node_type VARCHAR(20) NOT NULL,
    marker VARCHAR(20) DEFAULT 'NONE',
    pos_x INTEGER NOT NULL DEFAULT 0,
    pos_y INTEGER NOT NULL DEFAULT 0,
    node_width INTEGER NOT NULL DEFAULT 200,
    node_height INTEGER NOT NULL DEFAULT 40,
    order_index INTEGER NOT NULL DEFAULT 0,
    skills_csv TEXT,
    source_topic_id VARCHAR(260),
    source_node_id VARCHAR(80),
    source_file VARCHAR(400),
    external_url VARCHAR(1000),
    description TEXT
);

CREATE TABLE IF NOT EXISTS roadmap_edges (
    id VARCHAR(200) PRIMARY KEY,
    path_id VARCHAR(80) NOT NULL REFERENCES career_paths (id) ON DELETE CASCADE,
    source_node_id VARCHAR(140) NOT NULL REFERENCES roadmap_nodes (id) ON DELETE CASCADE,
    target_node_id VARCHAR(140) NOT NULL REFERENCES roadmap_nodes (id) ON DELETE CASCADE,
    edge_type VARCHAR(20) NOT NULL DEFAULT 'MAIN'
);

CREATE TABLE IF NOT EXISTS topic_resources (
    id BIGSERIAL PRIMARY KEY,
    node_id VARCHAR(140) NOT NULL REFERENCES roadmap_nodes (id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    provider VARCHAR(160),
    url VARCHAR(1000) NOT NULL,
    resource_type VARCHAR(32),
    pricing_type VARCHAR(32),
    verification_status VARCHAR(32)
);

CREATE TABLE IF NOT EXISTS student_node_progress (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    node_id VARCHAR(140) NOT NULL REFERENCES roadmap_nodes (id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'NOT_STARTED',
    mastery_source VARCHAR(20) NOT NULL DEFAULT 'SELF',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_student_node_progress UNIQUE (student_id, node_id)
);

CREATE INDEX IF NOT EXISTS idx_roadmap_phases_path ON roadmap_phases (path_id, order_index);
CREATE INDEX IF NOT EXISTS idx_roadmap_nodes_path ON roadmap_nodes (path_id, order_index);
CREATE INDEX IF NOT EXISTS idx_roadmap_nodes_parent ON roadmap_nodes (parent_id);
CREATE INDEX IF NOT EXISTS idx_roadmap_nodes_phase ON roadmap_nodes (phase_id);
CREATE INDEX IF NOT EXISTS idx_roadmap_edges_path ON roadmap_edges (path_id);
CREATE INDEX IF NOT EXISTS idx_roadmap_edges_source ON roadmap_edges (source_node_id);
CREATE INDEX IF NOT EXISTS idx_roadmap_edges_target ON roadmap_edges (target_node_id);
CREATE INDEX IF NOT EXISTS idx_topic_resources_node ON topic_resources (node_id);
CREATE INDEX IF NOT EXISTS idx_student_node_progress_student ON student_node_progress (student_id, status);
