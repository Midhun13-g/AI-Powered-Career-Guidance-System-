package com.careerguidance.service;

import com.careerguidance.entity.CareerPath;
import com.careerguidance.entity.RoadmapEdge;
import com.careerguidance.entity.RoadmapNode;
import com.careerguidance.entity.RoadmapPhase;
import com.careerguidance.repository.CareerPathRepository;
import com.careerguidance.repository.RoadmapPhaseRepository;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.jdbc.core.BatchPreparedStatementSetter;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Bulk-imports one generated roadmap graph. The source repository has no node
 * graph, so generated graphs carry a deterministic grouping derived from topic
 * titles (see developer-roadmap-analysis/scripts/build_all_roadmaps.py).
 * Only metadata and original resource URLs are stored.
 */
@Service
public class RoadmapGraphImporter {

    private static final int BATCH = 200;
    private static final String RESOURCE_SQL =
            "INSERT INTO topic_resources (node_id, title, provider, url, resource_type, pricing_type, verification_status) "
                    + "VALUES (?, ?, ?, ?, ?, ?, ?)";
    private static final String PROGRESS_SELECT =
            "SELECT student_id, node_id, status, mastery_source FROM student_node_progress "
                    + "WHERE node_id IN (SELECT id FROM roadmap_nodes WHERE path_id = ?)";
    private static final String PROGRESS_INSERT =
            "INSERT INTO student_node_progress (student_id, node_id, status, mastery_source, updated_at) "
                    + "SELECT ?, ?, ?, ?, CURRENT_TIMESTAMP WHERE EXISTS "
                    + "(SELECT 1 FROM roadmap_nodes WHERE id = ?) "
                    + "ON CONFLICT DO NOTHING";

    private final CareerPathRepository careerPathRepository;
    private final RoadmapPhaseRepository phaseRepository;
    private final JdbcTemplate jdbcTemplate;

    @PersistenceContext
    private EntityManager entityManager;

    public RoadmapGraphImporter(CareerPathRepository careerPathRepository,
                                RoadmapPhaseRepository phaseRepository,
                                JdbcTemplate jdbcTemplate) {
        this.careerPathRepository = careerPathRepository;
        this.phaseRepository = phaseRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional
    public int[] importGraph(JsonNode graph) {
        JsonNode pathNode = graph.path("path");
        String slug = text(pathNode, "id");
        if (slug == null) {
            return new int[]{0, 0, 0};
        }

        CareerPath path = careerPathRepository.findById(slug).orElseGet(CareerPath::new);
        path.setId(slug);
        String name = text(pathNode, "name");
        if (name != null) {
            path.setName(name);
        }
        path.setCategory(text(pathNode, "category"));
        path.setRoadmapUrl(text(pathNode, "roadmapUrl"));
        path.setSourceRepository(text(pathNode, "sourceRepository"));
        path.setSourceCommit(text(pathNode, "sourceCommit"));
        int topicCount = pathNode.path("topicCount").asInt(0);
        path.setTopicCount(topicCount);
        path.setHasGraph(true);
        careerPathRepository.save(path);

        Map<String, RoadmapPhase> phases = new HashMap<>();
        for (JsonNode phaseNode : graph.path("phases")) {
            RoadmapPhase phase = new RoadmapPhase();
            phase.setPath(path);
            phase.setPhaseKey(text(phaseNode, "id"));
            phase.setName(text(phaseNode, "name"));
            phase.setOrderIndex(phaseNode.path("orderIndex").asInt(0));
            phases.put(phase.getPhaseKey(), phaseRepository.save(phase));
        }

        Map<String, RoadmapNode> nodes = new HashMap<>();
        List<JsonNode> children = new ArrayList<>();
        int nodeCount = 0;
        for (JsonNode json : graph.path("nodes")) {
            String id = text(json, "id");
            if (id == null) {
                continue;
            }
            RoadmapNode node = new RoadmapNode();
            node.setId(id);
            node.setPath(path);
            String phaseId = text(json, "phaseId");
            node.setPhase(phaseId == null ? null : phases.get(phaseId));
            node.setTitle(text(json, "title"));
            node.setNodeType(text(json, "nodeType"));
            String marker = text(json, "marker");
            node.setMarker(marker == null ? "NONE" : marker);
            node.setX(json.path("x").asInt(0));
            node.setY(json.path("y").asInt(0));
            node.setWidth(json.path("width").asInt(200));
            node.setHeight(json.path("height").asInt(40));
            node.setOrderIndex(json.path("orderIndex").asInt(0));
            node.setSkillsCsv(join(json.path("skills")));
            node.setSourceTopicId(text(json, "sourceTopicId"));
            node.setSourceNodeId(text(json, "sourceNodeId"));
            node.setSourceFile(text(json, "sourceFile"));
            node.setExternalUrl(text(json, "externalUrl"));
            nodes.put(id, node);
            if (text(json, "parentId") == null) {
                entityManager.persist(node);
                if (++nodeCount % BATCH == 0) {
                    entityManager.flush();
                }
            } else {
                children.add(json);
            }
        }
        entityManager.flush();

        for (JsonNode json : children) {
            RoadmapNode node = nodes.get(text(json, "id"));
            RoadmapNode parent = nodes.get(text(json, "parentId"));
            if (node == null || parent == null) {
                continue;
            }
            node.setParent(parent);
            entityManager.persist(node);
            if (++nodeCount % BATCH == 0) {
                entityManager.flush();
            }
        }
        entityManager.flush();

        int edgeCount = 0;
        for (JsonNode json : graph.path("edges")) {
            RoadmapNode source = nodes.get(text(json, "sourceId"));
            RoadmapNode target = nodes.get(text(json, "targetId"));
            if (source == null || target == null) {
                continue;
            }
            RoadmapEdge edge = new RoadmapEdge();
            edge.setId(text(json, "id"));
            edge.setPath(path);
            edge.setSource(source);
            edge.setTarget(target);
            String type = text(json, "edgeType");
            edge.setEdgeType(type == null ? "MAIN" : type);
            entityManager.persist(edge);
            if (++edgeCount % BATCH == 0) {
                entityManager.flush();
            }
        }
        entityManager.flush();

        List<JsonNode> resources = new ArrayList<>();
        for (JsonNode json : graph.path("resources")) {
            if (text(json, "nodeId") != null && text(json, "url") != null) {
                resources.add(json);
            }
        }
        for (int start = 0; start < resources.size(); start += BATCH) {
            List<JsonNode> chunk = resources.subList(start, Math.min(start + BATCH, resources.size()));
            jdbcTemplate.batchUpdate(RESOURCE_SQL, new BatchPreparedStatementSetter() {
                @Override
                public void setValues(PreparedStatement statement, int index) throws SQLException {
                    JsonNode resource = chunk.get(index);
                    statement.setString(1, text(resource, "nodeId"));
                    statement.setString(2, cut(text(resource, "title"), 500));
                    statement.setString(3, cut(text(resource, "provider"), 160));
                    statement.setString(4, cut(text(resource, "url"), 1000));
                    statement.setString(5, cut(text(resource, "resourceType"), 32));
                    statement.setString(6, cut(text(resource, "pricingType"), 32));
                    statement.setString(7, cut(text(resource, "verificationStatus"), 32));
                }

                @Override
                public int getBatchSize() {
                    return chunk.size();
                }
            });
        }

        return new int[]{nodes.size(), edgeCount, resources.size()};
    }

    /**
     * Progress rows for one path, read before a refresh deletes its nodes. Topic
     * node ids are stable across generation, so the rows can be restored after
     * the improved graph has been imported.
     */
    public List<Map<String, Object>> readProgress(String slug) {
        return jdbcTemplate.queryForList(PROGRESS_SELECT, slug);
    }

    /**
     * Removes every node, edge, phase and resource of one path. Child rows are
     * deleted explicitly rather than relying on ON DELETE CASCADE, because
     * databases created before V24 carry Hibernate's non-cascading keys.
     */
    public void clearGraph(String slug) {
        String childNodes = "SELECT id FROM roadmap_nodes WHERE path_id = ?";
        jdbcTemplate.update("DELETE FROM topic_resources WHERE node_id IN (" + childNodes + ")", slug);
        jdbcTemplate.update("DELETE FROM student_node_progress WHERE node_id IN (" + childNodes + ")", slug);
        jdbcTemplate.update("DELETE FROM roadmap_edges WHERE path_id = ?", slug);
        jdbcTemplate.update("DELETE FROM roadmap_nodes WHERE path_id = ?", slug);
        jdbcTemplate.update("DELETE FROM roadmap_phases WHERE path_id = ?", slug);
    }

    public void restoreProgress(List<Map<String, Object>> rows) {
        for (Map<String, Object> row : rows) {
            jdbcTemplate.update(PROGRESS_INSERT,
                    row.get("student_id"),
                    row.get("node_id"),
                    row.get("status"),
                    row.get("mastery_source"),
                    row.get("node_id"));
        }
    }

    private static String join(JsonNode array) {
        if (array == null || !array.isArray()) {
            return null;
        }
        List<String> parts = new ArrayList<>();
        for (JsonNode item : array) {
            if (item.isTextual() && !item.asText().isBlank()) {
                parts.add(item.asText().trim().replace("|", "/"));
            }
        }
        return parts.isEmpty() ? null : String.join("|", parts);
    }

    private static String cut(String value, int max) {
        if (value == null) {
            return null;
        }
        return value.length() <= max ? value : value.substring(0, max);
    }

    private static String text(JsonNode node, String field) {
        JsonNode value = node.get(field);
        return value == null || value.isNull() ? null : value.asText();
    }
}
