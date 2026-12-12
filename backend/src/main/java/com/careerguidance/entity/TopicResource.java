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

/**
 * A learning resource attached to one roadmap node. Only metadata and the
 * original URL are stored; no third-party page text is copied.
 */
@Entity
@Table(name = "topic_resources")
public class TopicResource {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "node_id", nullable = false)
    private RoadmapNode node;

    @Column(nullable = false, length = 500)
    private String title;

    @Column(length = 160)
    private String provider;

    @Column(nullable = false, length = 1000)
    private String url;

    @Column(name = "resource_type", length = 32)
    private String resourceType;

    @Column(name = "pricing_type", length = 32)
    private String pricingType;

    @Column(name = "verification_status", length = 32)
    private String verificationStatus;

    public Long getId() { return id; }
    public RoadmapNode getNode() { return node; }
    public void setNode(RoadmapNode node) { this.node = node; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getProvider() { return provider; }
    public void setProvider(String provider) { this.provider = provider; }
    public String getUrl() { return url; }
    public void setUrl(String url) { this.url = url; }
    public String getResourceType() { return resourceType; }
    public void setResourceType(String resourceType) { this.resourceType = resourceType; }
    public String getPricingType() { return pricingType; }
    public void setPricingType(String pricingType) { this.pricingType = pricingType; }
    public String getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(String verificationStatus) { this.verificationStatus = verificationStatus; }
}
