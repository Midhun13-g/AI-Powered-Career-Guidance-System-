package com.careerguidance.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * A career path (roadmap) catalogue entry. The id is the natural key: the
 * roadmap slug from the extracted dataset (e.g. "backend").
 */
@Entity
@Table(name = "career_paths")
public class CareerPath {

    @Id
    @Column(length = 80)
    private String id;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(length = 80)
    private String category;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "roadmap_url", length = 255)
    private String roadmapUrl;

    @Column(name = "source_repository", length = 255)
    private String sourceRepository;

    @Column(name = "source_commit", length = 64)
    private String sourceCommit;

    @Column(name = "topic_count", nullable = false)
    private Integer topicCount = 0;

    @Column(name = "has_graph", nullable = false)
    private boolean hasGraph = false;

    @Column(name = "roadmap_type", nullable = false, length = 20)
    private String roadmapType = "SKILL";

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getRoadmapUrl() { return roadmapUrl; }
    public void setRoadmapUrl(String roadmapUrl) { this.roadmapUrl = roadmapUrl; }
    public String getSourceRepository() { return sourceRepository; }
    public void setSourceRepository(String sourceRepository) { this.sourceRepository = sourceRepository; }
    public String getSourceCommit() { return sourceCommit; }
    public void setSourceCommit(String sourceCommit) { this.sourceCommit = sourceCommit; }
    public Integer getTopicCount() { return topicCount; }
    public void setTopicCount(Integer topicCount) { this.topicCount = topicCount; }
    public boolean isHasGraph() { return hasGraph; }
    public void setHasGraph(boolean hasGraph) { this.hasGraph = hasGraph; }
    public String getRoadmapType() { return roadmapType; }
    public void setRoadmapType(String roadmapType) { this.roadmapType = roadmapType; }
}
