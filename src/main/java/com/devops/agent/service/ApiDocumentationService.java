package com.devops.agent.service;

import com.devops.agent.model.ApiDocResult;
import com.devops.agent.model.EndpointInfo;
import com.devops.agent.model.ProjectContext;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Orchestrates the full API documentation generation pipeline:
 *   1. Delegates to RouteScannerService to discover endpoints
 *   2. Formats results into Markdown and JSON
 *   3. Returns a complete ApiDocResult
 */
@Service
public class ApiDocumentationService {

    private static final Logger log =
            LoggerFactory.getLogger(ApiDocumentationService.class);

    private final RouteScannerService scanner;
    private final ObjectMapper mapper;

    public ApiDocumentationService(
            RouteScannerService scanner,
            ObjectMapper mapper
    ) {
        this.scanner = scanner;
        this.mapper  = mapper;
    }

    /* ════════════════════════════════════════════════════════
       MAIN ENTRY
    ════════════════════════════════════════════════════════ */

    public ApiDocResult generate(ProjectContext ctx) {

        ApiDocResult result = new ApiDocResult();
        List<String> warnings = new ArrayList<>();

        result.setProjectType(ctx.getProjectType());
        result.setBaseUrl("http://localhost:" +
                (ctx.getDetectedPort() != null ? ctx.getDetectedPort() : "8080"));

        log.info("[API-DOC] Scanning {} project for API endpoints", ctx.getProjectType());

        // ── Scan ──
        List<EndpointInfo> endpoints = scanner.scan(ctx, warnings);

        result.setEndpoints(endpoints);
        result.setTotalEndpoints(endpoints.size());
        result.setWarnings(warnings);

        if (endpoints.isEmpty()) {
            warnings.add("No API endpoints detected. " +
                    "Ensure controllers/routes are included in the repository.");
        }

        log.info("[API-DOC] Found {} endpoints, {} warnings",
                endpoints.size(), warnings.size());

        // ── Format ──
        result.setMarkdownDoc(buildMarkdown(result));
        result.setJsonDoc(buildJson(endpoints));

        return result;
    }

    /* ════════════════════════════════════════════════════════
       MARKDOWN FORMATTER
    ════════════════════════════════════════════════════════ */

    private String buildMarkdown(ApiDocResult result) {

        StringBuilder sb = new StringBuilder();

        sb.append("# API Documentation\n\n");
        sb.append("> **Project:** ").append(result.getProjectType()).append("  \n");
        sb.append("> **Base URL:** `").append(result.getBaseUrl()).append("`  \n");
        sb.append("> **Total Endpoints:** ").append(result.getTotalEndpoints()).append("\n\n");

        if (result.getTotalEndpoints() == 0) {
            sb.append("_No endpoints detected._\n");
            return sb.toString();
        }

        // Group by controller
        Map<String, List<EndpointInfo>> byController = groupByController(result.getEndpoints());

        for (Map.Entry<String, List<EndpointInfo>> entry : byController.entrySet()) {

            String controller = entry.getKey();
            List<EndpointInfo> eps = entry.getValue();

            sb.append("---\n\n");
            sb.append("## ").append(controller).append("\n\n");

            for (EndpointInfo ep : eps) {
                sb.append("### ")
                        .append(methodBadge(ep.getMethod())).append(" ")
                        .append("`").append(ep.getPath()).append("`\n\n");

                if (ep.getMethodName() != null && !ep.getMethodName().isBlank()) {
                    sb.append("**Handler:** `").append(ep.getMethodName()).append("`  \n");
                }

                if (ep.getFramework() != null && !ep.getFramework().isBlank()) {
                    sb.append("**Framework:** ").append(ep.getFramework()).append("  \n");
                }

                if (ep.getDescription() != null && !ep.getDescription().isBlank()) {
                    sb.append("**Description:** ").append(ep.getDescription()).append("  \n");
                }

                sb.append("\n");

                // Path params
                if (!ep.getPathParams().isEmpty()) {
                    sb.append("**Path Parameters:**\n\n");
                    for (String p : ep.getPathParams()) {
                        sb.append("| `").append(p).append("` | path | required |\n");
                    }
                    sb.append("\n");
                }

                // Query params
                if (!ep.getQueryParams().isEmpty()) {
                    sb.append("**Query Parameters:**\n\n");
                    sb.append("| Name | In | Required |\n");
                    sb.append("|------|----|----------|\n");
                    for (String q : ep.getQueryParams()) {
                        sb.append("| `").append(q).append("` | query | optional |\n");
                    }
                    sb.append("\n");
                }

                // Request body
                if (ep.getRequestBody() != null && !ep.getRequestBody().isBlank()) {
                    sb.append("**Request Body:** `").append(ep.getRequestBody()).append("`\n\n");
                }

                // Response
                if (ep.getResponseType() != null && !ep.getResponseType().isBlank()) {
                    String statusCode = inferStatusCode(ep.getMethod());
                    sb.append("**Response:** `").append(statusCode).append("` — ")
                            .append(ep.getResponseType()).append("\n\n");
                } else {
                    sb.append("**Response:** `").append(inferStatusCode(ep.getMethod()))
                            .append(" OK`\n\n");
                }
            }
        }

        // Warnings
        if (!result.getWarnings().isEmpty()) {
            sb.append("---\n\n## ⚠️ Parser Warnings\n\n");
            for (String w : result.getWarnings()) {
                sb.append("- ").append(w).append("\n");
            }
        }

        return sb.toString();
    }

    /* ════════════════════════════════════════════════════════
       JSON FORMATTER
    ════════════════════════════════════════════════════════ */

    private String buildJson(List<EndpointInfo> endpoints) {
        try {
            // Build a simple OpenAPI-like structure
            Map<String, Object> doc = new LinkedHashMap<>();
            doc.put("openapi", "3.0.0");
            doc.put("info", Map.of(
                    "title", "Generated API Documentation",
                    "version", "1.0.0",
                    "description", "Auto-generated by DevOpsPilot AI"
            ));

            Map<String, Object> paths = new LinkedHashMap<>();

            for (EndpointInfo ep : endpoints) {
                String path = ep.getPath() != null ? ep.getPath() : "/";
                paths.computeIfAbsent(path, k -> new LinkedHashMap<>());

                @SuppressWarnings("unchecked")
                Map<String, Object> pathObj = (Map<String, Object>) paths.get(path);

                String method = ep.getMethod() != null
                        ? ep.getMethod().toLowerCase()
                        : "get";

                Map<String, Object> operation = new LinkedHashMap<>();
                operation.put("summary", ep.getDescription() != null && !ep.getDescription().isBlank()
                        ? ep.getDescription()
                        : ep.getMethodName() != null ? ep.getMethodName() : path);
                operation.put("operationId", ep.getMethodName() != null ? ep.getMethodName() : "");
                operation.put("tags", List.of(
                        ep.getControllerName() != null ? ep.getControllerName() : "default"
                ));

                // Parameters
                List<Map<String, Object>> params = new ArrayList<>();
                for (String p : ep.getPathParams()) {
                    params.add(Map.of(
                            "name", p,
                            "in", "path",
                            "required", true,
                            "schema", Map.of("type", "string")
                    ));
                }
                for (String q : ep.getQueryParams()) {
                    params.add(Map.of(
                            "name", q,
                            "in", "query",
                            "required", false,
                            "schema", Map.of("type", "string")
                    ));
                }
                if (!params.isEmpty()) operation.put("parameters", params);

                // Request body
                if (ep.getRequestBody() != null && !ep.getRequestBody().isBlank()) {
                    operation.put("requestBody", Map.of(
                            "required", true,
                            "content", Map.of(
                                    "application/json", Map.of(
                                            "schema", Map.of(
                                                    "type", "object",
                                                    "description", ep.getRequestBody()
                                            )
                                    )
                            )
                    ));
                }

                // Response
                String statusCode = inferStatusCode(ep.getMethod());
                operation.put("responses", Map.of(
                        statusCode, Map.of(
                                "description",
                                ep.getResponseType() != null && !ep.getResponseType().isBlank()
                                        ? ep.getResponseType()
                                        : "Success"
                        )
                ));

                pathObj.put(method, operation);
            }

            doc.put("paths", paths);

            return mapper.writerWithDefaultPrettyPrinter().writeValueAsString(doc);

        } catch (Exception e) {
            log.warn("[API-DOC] JSON build failed: {}", e.getMessage());
            return "{}";
        }
    }

    /* ════════════════════════════════════════════════════════
       UTILITIES
    ════════════════════════════════════════════════════════ */

    private Map<String, List<EndpointInfo>> groupByController(List<EndpointInfo> endpoints) {
        Map<String, List<EndpointInfo>> map = new LinkedHashMap<>();
        for (EndpointInfo ep : endpoints) {
            String key = ep.getControllerName() != null
                    ? ep.getControllerName()
                    : "Unknown";
            map.computeIfAbsent(key, k -> new ArrayList<>()).add(ep);
        }
        return map;
    }

    private String methodBadge(String method) {
        if (method == null) return "❓";
        return switch (method.toUpperCase()) {
            case "GET"    -> "🟢 GET";
            case "POST"   -> "🔵 POST";
            case "PUT"    -> "🟡 PUT";
            case "PATCH"  -> "🟠 PATCH";
            case "DELETE" -> "🔴 DELETE";
            default       -> method;
        };
    }

    private String inferStatusCode(String method) {
        if (method == null) return "200";
        return switch (method.toUpperCase()) {
            case "POST"   -> "201";
            case "DELETE" -> "204";
            default       -> "200";
        };
    }
}