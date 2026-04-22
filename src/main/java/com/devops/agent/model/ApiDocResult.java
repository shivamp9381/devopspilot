package com.devops.agent.model;

import java.util.ArrayList;
import java.util.List;

/**
 * Full API documentation result for a scanned repository.
 */
public class ApiDocResult {

    private String projectType;
    private String baseUrl;
    private int totalEndpoints;
    private List<EndpointInfo> endpoints = new ArrayList<>();
    private List<String> warnings        = new ArrayList<>();  // partial parse issues
    private String markdownDoc;   // full markdown representation
    private String jsonDoc;       // JSON representation (stringified)

    public ApiDocResult() {}

    /* ── Getters & Setters ── */

    public String getProjectType() { return projectType; }
    public void setProjectType(String projectType) { this.projectType = projectType; }

    public String getBaseUrl() { return baseUrl; }
    public void setBaseUrl(String baseUrl) { this.baseUrl = baseUrl; }

    public int getTotalEndpoints() { return totalEndpoints; }
    public void setTotalEndpoints(int totalEndpoints) { this.totalEndpoints = totalEndpoints; }

    public List<EndpointInfo> getEndpoints() { return endpoints; }
    public void setEndpoints(List<EndpointInfo> endpoints) { this.endpoints = endpoints; }

    public List<String> getWarnings() { return warnings; }
    public void setWarnings(List<String> warnings) { this.warnings = warnings; }

    public String getMarkdownDoc() { return markdownDoc; }
    public void setMarkdownDoc(String markdownDoc) { this.markdownDoc = markdownDoc; }

    public String getJsonDoc() { return jsonDoc; }
    public void setJsonDoc(String jsonDoc) { this.jsonDoc = jsonDoc; }
}