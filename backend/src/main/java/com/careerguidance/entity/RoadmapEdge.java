package com.careerguidance.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** An explicit connector between two roadmap nodes (main path or related branch). */
@Entity
@Table(name = "roadmap_edges")
public class RoadmapEdge {

    @Id
    @Column(length = 200)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "path_id", nullable = false)
    private CareerPath path;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "source_node_id", nullable = false)
    private RoadmapNode source;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "target_node_id", nullable = false)
    private RoadmapNode target;

    /** MAIN, RELATED or ALTERNATIVE. */
    @Column(name = "edge_type", nullable = false, length = 20)
    private String edgeType = "MAIN";

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public CareerPath getPath() { return path; }
    public void setPath(CareerPath path) { this.path = path; }
    public RoadmapNode getSource() { return source; }
    public void setSource(RoadmapNode source) { this.source = source; }
    public RoadmapNode getTarget() { return target; }
    public void setTarget(RoadmapNode target) { this.target = target; }
    public String getEdgeType() { return edgeType; }
    public void setEdgeType(String edgeType) { this.edgeType = edgeType; }
}
