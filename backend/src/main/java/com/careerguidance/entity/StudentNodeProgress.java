package com.careerguidance.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.LocalDateTime;

/** Per-student progress for one roadmap node. */
@Entity
@Table(name = "student_node_progress",
        uniqueConstraints = @UniqueConstraint(columnNames = {"student_id", "node_id"}))
public class StudentNodeProgress {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "node_id", nullable = false)
    private RoadmapNode node;

    @Column(nullable = false, length = 20)
    private String status = "NOT_STARTED";

    /** SELF, ASSESSMENT or RESUME. */
    @Column(name = "mastery_source", nullable = false, length = 20)
    private String masterySource = "SELF";

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PrePersist
    @PreUpdate
    void touch() { updatedAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public User getStudent() { return student; }
    public void setStudent(User student) { this.student = student; }
    public RoadmapNode getNode() { return node; }
    public void setNode(RoadmapNode node) { this.node = node; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getMasterySource() { return masterySource; }
    public void setMasterySource(String masterySource) { this.masterySource = masterySource; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
