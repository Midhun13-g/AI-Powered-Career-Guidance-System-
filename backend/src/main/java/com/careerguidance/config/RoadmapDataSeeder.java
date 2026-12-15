package com.careerguidance.config;

import com.careerguidance.entity.CareerPath;
import com.careerguidance.entity.RoadmapEdge;
import com.careerguidance.entity.RoadmapNode;
import com.careerguidance.entity.RoadmapPhase;
import com.careerguidance.entity.TopicResource;
import com.careerguidance.repository.CareerPathRepository;
import com.careerguidance.repository.RoadmapEdgeRepository;
import com.careerguidance.repository.RoadmapNodeRepository;
import com.careerguidance.repository.RoadmapPhaseRepository;
import com.careerguidance.repository.TopicResourceRepository;
import com.careerguidance.service.RoadmapGraphImporter;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Imports the extracted roadmap catalogue, the hand-authored backend graph and
 * every generated roadmap graph. Each generated graph is imported in its own
 * transaction with batch inserts, and skipped on later boots.
 *
 * <p>The source repository ships topic content but no node relationships, so
 * graph structure is independently derived (see build_all_roadmaps.py). No topic
 * prose is imported.</p>
 */
@Component
public class RoadmapDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(RoadmapDataSeeder.class);

    private final CareerPathRepository careerPathRepository;
    private final RoadmapPhaseRepository phaseRepository;
    private final RoadmapNodeRepository nodeRepository;
    private final RoadmapEdgeRepository edgeRepository;
    private final TopicResourceRepository resourceRepository;
    private final RoadmapGraphImporter graphImporter;
    private final ObjectMapper objectMapper;
    private final TransactionTemplate transactionTemplate;

    @Value("${app.roadmap.seed:true}")
    private boolean seedEnabled;

    /**
     * Re-import generated graphs that already exist instead of skipping them.
     * Used after the generator's grouping changes: progress on topic nodes is
     * preserved because topic node ids stay stable.
     */
    @Value("${app.roadmap.refresh:false}")
    private boolean refreshExisting;

    /** Re-import only the packaged backend graph (used after replacing it with the official export). */
    @Value("${app.roadmap.refresh-backend:false}")
    private boolean refreshBackend;

    public RoadmapDataSeeder(CareerPathRepository careerPathRepository,
                             RoadmapPhaseRepository phaseRepository,
                             RoadmapNodeRepository nodeRepository,
                             RoadmapEdgeRepository edgeRepository,
                             TopicResourceRepository resourceRepository,
                             RoadmapGraphImporter graphImporter,
                             ObjectMapper objectMapper,
                             PlatformTransactionManager transactionManager) {
        this.careerPathRepository = careerPathRepository;
        this.phaseRepository = phaseRepository;
        this.nodeRepository = nodeRepository;
        this.edgeRepository = edgeRepository;
        this.resourceRepository = resourceRepository;
        this.graphImporter = graphImporter;
        this.objectMapper = objectMapper;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!seedEnabled) {
            return;
        }

        JsonNode paths = read("roadmaps/paths.json");
        if (paths == null || !paths.isArray()) {
            log.warn("[roadmap] paths.json missing or invalid - skipping roadmap import");
            return;
        }
        int pathCount = 0;
        for (JsonNode path : paths) {
            String id = text(path, "id");
            if (id == null || id.isBlank()) {
                continue;
            }
            CareerPath entity = careerPathRepository.findById(id).orElseGet(CareerPath::new);
            boolean isNew = entity.getId() == null;
            entity.setId(id);
            entity.setName(text(path, "name"));
            entity.setCategory(text(path, "category"));
            String roadmapType = text(path, "roadmapType");
            entity.setRoadmapType(roadmapType != null && !roadmapType.isBlank() ? roadmapType.toUpperCase() : "SKILL");
            entity.setRoadmapUrl(text(path, "roadmapUrl"));
            entity.setSourceRepository(text(path, "sourceRepository"));
            entity.setSourceCommit(text(path, "sourceCommit"));
            if (isNew) {
                entity.setTopicCount(path.path("topicCount").asInt(0));
                entity.setHasGraph(path.path("hasGraph").asBoolean(false));
            } else if (!entity.isHasGraph()) {
                entity.setTopicCount(path.path("topicCount").asInt(0));
                if (path.path("hasGraph").asBoolean(false)) {
                    entity.setHasGraph(true);
                }
            }
            careerPathRepository.save(entity);
            pathCount++;
        }
        log.info("[roadmap] career paths upserted: {}", pathCount);

        JsonNode backend = read("roadmaps/backend.json");
        if (backend != null && !backend.path("path").isMissingNode()) {
            try {
                transactionTemplate.executeWithoutResult(status -> importBackendGraph(backend));
            } catch (RuntimeException ex) {
                log.error("[roadmap] backend graph import failed: {}", ex.getMessage());
            }
        }

        JsonNode generated = read("roadmaps/all_roadmaps.json");
        if (generated == null || !generated.path("roadmaps").isArray()) {
            log.warn("[roadmap] all_roadmaps.json missing - only the backend graph is available");
            return;
        }
        int imported = 0;
        int refreshed = 0;
        int skipped = 0;
        int failed = 0;
        long started = System.currentTimeMillis();
        for (JsonNode graph : generated.path("roadmaps")) {
            String slug = text(graph.path("path"), "id");
            if (slug == null) {
                continue;
            }
            boolean present = nodeRepository.countByPathId(slug) > 0;
            if (present && !refreshExisting) {
                skipped++;
                continue;
            }
            try {
                int[] counts = transactionTemplate.execute(status -> {
                    List<Map<String, Object>> progress = present
                            ? graphImporter.readProgress(slug)
                            : new ArrayList<>();
                    if (present) {
                        graphImporter.clearGraph(slug);
                    }
                    int[] result = graphImporter.importGraph(graph);
                    if (!progress.isEmpty()) {
                        graphImporter.restoreProgress(progress);
                    }
                    return result;
                });
                if (counts == null) {
                    counts = new int[]{0, 0, 0};
                }
                if (present) {
                    refreshed++;
                } else {
                    imported++;
                }
                int done = imported + refreshed;
                if (done % 5 == 0) {
                    log.info("[roadmap] imported {} generated graphs (last: {} nodes/{} edges/{} resources)",
                            done, counts[0], counts[1], counts[2]);
                }
            } catch (RuntimeException ex) {
                failed++;
                log.error("[roadmap] graph '{}' import failed: {}", slug, ex.getMessage());
            }
        }
        log.info("[roadmap] generated graphs imported: {}, refreshed: {}, already present: {}, failed: {}, elapsed: {}s",
                imported, refreshed, skipped, failed, (System.currentTimeMillis() - started) / 1000);
    }

    private void importBackendGraph(JsonNode backend) {
        String slug = text(backend.path("path"), "id");
        if (slug == null) {
            log.warn("[roadmap] backend.json has no path id");
            return;
        }
        CareerPath path = careerPathRepository.findById(slug).orElse(null);
        if (path == null) {
            log.warn("[roadmap] career path '{}' not found after path import", slug);
            return;
        }
        String graphName = text(backend.path("path"), "name");
        if (graphName != null && !graphName.isBlank()) {
            path.setName(graphName);
        }
        String graphCategory = text(backend.path("path"), "category");
        if (graphCategory != null && !graphCategory.isBlank()) {
            path.setCategory(graphCategory);
        }
        path.setHasGraph(true);
        careerPathRepository.save(path);

        long existing = nodeRepository.countByPathId(slug);
        log.info("[roadmap] backend payload: {} nodes / {} edges, refresh={}, stored nodes={}",
                backend.path("nodes").size(), backend.path("edges").size(), refreshBackend, existing);
        if (existing > 0) {
            if (!refreshBackend) {
                log.info("[roadmap] graph for '{}' already imported - skipping", slug);
                return;
            }
            List<Map<String, Object>> progress = graphImporter.readProgress(slug);
            graphImporter.clearGraph(slug);
            importBackendBody(path, slug, backend);
            graphImporter.restoreProgress(progress);
            return;
        }
        importBackendBody(path, slug, backend);
    }

    private void importBackendBody(CareerPath path, String slug, JsonNode backend) {

        Map<String, RoadmapPhase> phases = new HashMap<>();
        for (JsonNode phaseNode : backend.path("phases")) {
            RoadmapPhase phase = new RoadmapPhase();
            phase.setPath(path);
            phase.setPhaseKey(text(phaseNode, "id"));
            phase.setName(text(phaseNode, "name"));
            phase.setOrderIndex(phaseNode.path("orderIndex").asInt(0));
            phases.put(phase.getPhaseKey(), phaseRepository.save(phase));
        }

        Map<String, RoadmapNode> nodes = new HashMap<>();
        List<JsonNode> nodeJson = new ArrayList<>();
        for (JsonNode nodeJsonNode : backend.path("nodes")) {
            RoadmapNode node = new RoadmapNode();
            node.setId(text(nodeJsonNode, "id"));
            node.setPath(path);
            String phaseId = text(nodeJsonNode, "phaseId");
            node.setPhase(phaseId == null ? null : phases.get(phaseId));
            node.setTitle(text(nodeJsonNode, "title"));
            node.setNodeType(text(nodeJsonNode, "nodeType"));
            node.setMarker(text(nodeJsonNode, "marker") == null ? "NONE" : text(nodeJsonNode, "marker"));
            node.setX(nodeJsonNode.path("x").asInt(0));
            node.setY(nodeJsonNode.path("y").asInt(0));
            node.setWidth(nodeJsonNode.path("width").asInt(200));
            node.setHeight(nodeJsonNode.path("height").asInt(40));
            node.setOrderIndex(nodeJsonNode.path("orderIndex").asInt(0));
            node.setSkillsCsv(join(nodeJsonNode.path("skills")));
            node.setSourceTopicId(text(nodeJsonNode, "sourceTopicId"));
            node.setSourceNodeId(text(nodeJsonNode, "sourceNodeId"));
            node.setSourceFile(text(nodeJsonNode, "sourceFile"));
            node.setExternalUrl(text(nodeJsonNode, "externalUrl"));
            nodes.put(node.getId(), nodeRepository.save(node));
            nodeJson.add(nodeJsonNode);
        }
        for (JsonNode nodeJsonNode : nodeJson) {
            String parentId = text(nodeJsonNode, "parentId");
            if (parentId != null) {
                RoadmapNode child = nodes.get(text(nodeJsonNode, "id"));
                RoadmapNode parent = nodes.get(parentId);
                if (child != null && parent != null) {
                    child.setParent(parent);
                    nodeRepository.save(child);
                }
            }
        }
        log.info("[roadmap] graph '{}' nodes imported: {}", slug, nodes.size());

        int edgeCount = 0;
        for (JsonNode edgeNode : backend.path("edges")) {
            RoadmapNode source = nodes.get(text(edgeNode, "sourceId"));
            RoadmapNode target = nodes.get(text(edgeNode, "targetId"));
            if (source == null || target == null) {
                continue;
            }
            RoadmapEdge edge = new RoadmapEdge();
            edge.setId(text(edgeNode, "id"));
            edge.setPath(path);
            edge.setSource(source);
            edge.setTarget(target);
            edge.setEdgeType(text(edgeNode, "edgeType") == null ? "MAIN" : text(edgeNode, "edgeType"));
            edgeRepository.save(edge);
            edgeCount++;
        }
        log.info("[roadmap] graph '{}' edges imported: {}", slug, edgeCount);

        Set<String> seen = new HashSet<>();
        int resourceCount = 0;
        for (JsonNode resourceNode : backend.path("resources")) {
            RoadmapNode node = nodes.get(text(resourceNode, "nodeId"));
            String url = text(resourceNode, "url");
            if (node == null || url == null) {
                continue;
            }
            if (!seen.add(node.getId() + "|" + url)) {
                continue;
            }
            TopicResource resource = new TopicResource();
            resource.setNode(node);
            resource.setTitle(text(resourceNode, "title"));
            resource.setProvider(text(resourceNode, "provider"));
            resource.setUrl(url);
            resource.setResourceType(text(resourceNode, "resourceType"));
            resource.setPricingType(text(resourceNode, "pricingType"));
            resource.setVerificationStatus(text(resourceNode, "verificationStatus"));
            resourceRepository.save(resource);
            resourceCount++;
        }
        log.info("[roadmap] graph '{}' resources imported: {}", slug, resourceCount);
    }

    private JsonNode read(String classpathLocation) {
        ClassPathResource resource = new ClassPathResource(classpathLocation);
        if (!resource.exists()) {
            return null;
        }
        try (InputStream in = resource.getInputStream()) {
            return objectMapper.readTree(in);
        } catch (Exception ex) {
            log.warn("[roadmap] could not read {}: {}", classpathLocation, ex.getMessage());
            return null;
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

    private static String text(JsonNode node, String field) {
        JsonNode value = node.get(field);
        return value == null || value.isNull() ? null : value.asText();
    }
}
