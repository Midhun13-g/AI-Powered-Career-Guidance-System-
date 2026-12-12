package com.careerguidance.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** A learning phase used for filtering and ordering roadmap nodes. */
@Entity
@Table(name = "roadmap_phases")
public class RoadmapPhase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "path_id", nullable = false)
    private CareerPath path;

    @Column(name = "phase_key", nullable = false, length = 80)
    private String phaseKey;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(name = "order_index", nullable = false)
    private Integer orderIndex = 0;

    public Long getId() { return id; }
    public CareerPath getPath() { return path; }
    public void setPath(CareerPath path) { this.path = path; }
    public String getPhaseKey() { return phaseKey; }
    public void setPhaseKey(String phaseKey) { this.phaseKey = phaseKey; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public Integer getOrderIndex() { return orderIndex; }
    public void setOrderIndex(Integer orderIndex) { this.orderIndex = orderIndex; }
}
