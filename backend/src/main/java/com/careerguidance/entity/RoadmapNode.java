package com.careerguidance.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * One visual node of a roadmap. Nodes are stored explicitly (positions, parent,
 * type, marker) so the React canvas never hardcodes the graph.
 *
 * <p>Leaf topics come from the extracted dataset and keep their source topic id
 * and source node id; group/link nodes are authored scaffolding because the
 * upstream repository does not ship its node graph.</p>
 */
@Entity
@Table(name = "roadmap_nodes")
public class RoadmapNode {

    @Id
    @Column(length = 140)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "path_id", nullable = false)
    private CareerPath path;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "phase_id")
    private RoadmapPhase phase;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_id")
    private RoadmapNode parent;

    @Column(nullable = false, length = 300)
    private String title;

    @Column(name = "node_type", nullable = false, length = 20)
    private String nodeType;

    @Column(length = 20)
    private String marker = "NONE";

    @Column(name = "pos_x", nullable = false)
    private Integer x = 0;

    @Column(name = "pos_y", nullable = false)
    private Integer y = 0;

    @Column(name = "node_width", nullable = false)
    private Integer width = 200;

    @Column(name = "node_height", nullable = false)
    private Integer height = 40;

    @Column(name = "order_index", nullable = false)
    private Integer orderIndex = 0;

    /** Pipe separated lowercase skill keywords used for personalization matching. */
    @Column(name = "skills_csv", columnDefinition = "TEXT")
    private String skillsCsv;

    @Column(name = "source_topic_id", length = 260)
    private String sourceTopicId;

    @Column(name = "source_node_id", length = 80)
    private String sourceNodeId;

    @Column(name = "source_file", length = 400)
    private String sourceFile;

    @Column(name = "external_url", length = 1000)
    private String externalUrl;

    /** Reserved for licensed descriptions; intentionally null for source topics. */
    @Column(columnDefinition = "TEXT")
    private String description;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public CareerPath getPath() { return path; }
    public void setPath(CareerPath path) { this.path = path; }
    public RoadmapPhase getPhase() { return phase; }
    public void setPhase(RoadmapPhase phase) { this.phase = phase; }
    public RoadmapNode getParent() { return parent; }
    public void setParent(RoadmapNode parent) { this.parent = parent; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getNodeType() { return nodeType; }
    public void setNodeType(String nodeType) { this.nodeType = nodeType; }
    public String getMarker() { return marker; }
    public void setMarker(String marker) { this.marker = marker; }
    public Integer getX() { return x; }
    public void setX(Integer x) { this.x = x; }
    public Integer getY() { return y; }
    public void setY(Integer y) { this.y = y; }
    public Integer getWidth() { return width; }
    public void setWidth(Integer width) { this.width = width; }
    public Integer getHeight() { return height; }
    public void setHeight(Integer height) { this.height = height; }
    public Integer getOrderIndex() { return orderIndex; }
    public void setOrderIndex(Integer orderIndex) { this.orderIndex = orderIndex; }
    public String getSkillsCsv() { return skillsCsv; }
    public void setSkillsCsv(String skillsCsv) { this.skillsCsv = skillsCsv; }
    public String getSourceTopicId() { return sourceTopicId; }
    public void setSourceTopicId(String sourceTopicId) { this.sourceTopicId = sourceTopicId; }
    public String getSourceNodeId() { return sourceNodeId; }
    public void setSourceNodeId(String sourceNodeId) { this.sourceNodeId = sourceNodeId; }
    public String getSourceFile() { return sourceFile; }
    public void setSourceFile(String sourceFile) { this.sourceFile = sourceFile; }
    public String getExternalUrl() { return externalUrl; }
    public void setExternalUrl(String externalUrl) { this.externalUrl = externalUrl; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
}
