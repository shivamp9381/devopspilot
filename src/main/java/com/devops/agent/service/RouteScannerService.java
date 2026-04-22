package com.devops.agent.service;

import com.devops.agent.model.EndpointInfo;
import com.devops.agent.model.ProjectContext;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Scans all source files in a ProjectContext and collects API endpoint
 * definitions by delegating to EndpointParserService per file type.
 *
 * Skips irrelevant directories (node_modules, .git, target, dist, build, vendor).
 */
@Service
public class RouteScannerService {

    private static final Logger log =
            LoggerFactory.getLogger(RouteScannerService.class);

    private static final Set<String> SKIP_DIRS = Set.of(
            "node_modules", ".git", "target", "dist",
            "build", "vendor", "__pycache__", ".mvn"
    );

    private final EndpointParserService parser;

    public RouteScannerService(EndpointParserService parser) {
        this.parser = parser;
    }

    /**
     * Scan all files in the context and return discovered endpoints.
     * Never throws — returns partial results on errors.
     */
    public List<EndpointInfo> scan(
            ProjectContext ctx,
            List<String> warnings
    ) {
        List<EndpointInfo> all = new ArrayList<>();

        Map<String, String> contents = ctx.getFileContents();
        if (contents == null || contents.isEmpty()) {
            warnings.add("No file contents available to scan.");
            return all;
        }

        String projectType = ctx.getProjectType();

        for (Map.Entry<String, String> entry : contents.entrySet()) {

            String fileName = entry.getKey();
            String content  = entry.getValue();

            // Skip ignored directories
            if (shouldSkip(fileName)) continue;

            // Skip empty or binary-like content
            if (content == null || content.isBlank()) continue;
            if (content.length() > 200_000) {
                warnings.add("Skipped large file: " + fileName);
                continue;
            }

            try {
                List<EndpointInfo> found = parseFile(fileName, content, projectType);

                // Tag each endpoint with short filename (not full path)
                String shortName = shortName(fileName);
                found.forEach(ep -> {
                    if (ep.getControllerName() == null || ep.getControllerName().isBlank()) {
                        ep.setControllerName(shortName);
                    }
                });

                all.addAll(found);

            } catch (Exception e) {
                warnings.add("Parse error in " + fileName + ": " + e.getMessage());
                log.warn("[SCANNER] Error scanning {}: {}", fileName, e.getMessage());
            }
        }

        // Deduplicate: same method + path (can happen with multi-file patterns)
        List<EndpointInfo> deduped = deduplicate(all);

        // Sort: by path, then method
        deduped.sort(Comparator
                .comparing(EndpointInfo::getPath, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(EndpointInfo::getMethod, Comparator.nullsLast(Comparator.naturalOrder()))
        );

        log.info("[SCANNER] Found {} unique endpoints across {} files",
                deduped.size(), contents.size());

        return deduped;
    }

    /* ── File dispatch ── */

    private List<EndpointInfo> parseFile(
            String fileName,
            String content,
            String projectType
    ) {
        String lower = fileName.toLowerCase();

        // Spring Boot — Java files in controller/controller packages
        if (lower.endsWith(".java")) {
            if (content.contains("@RestController") ||
                    content.contains("@Controller")) {
                return parser.parseSpringBootFile(fileName, content);
            }
            return Collections.emptyList();
        }

        // JavaScript / TypeScript — Express routes
        if (lower.endsWith(".js") || lower.endsWith(".ts") || lower.endsWith(".mjs")) {
            if (content.contains(".get(") || content.contains(".post(") ||
                    content.contains(".put(") || content.contains(".delete(") ||
                    content.contains(".patch(") || content.contains("Router()")) {
                return parser.parseExpressFile(fileName, content);
            }
            return Collections.emptyList();
        }

        // Python — Flask or FastAPI
        if (lower.endsWith(".py")) {
            if (content.contains("@app.route") || content.contains("@blueprint")) {
                return parser.parseFlaskFile(fileName, content);
            }
            if (content.contains("@app.get") || content.contains("@app.post") ||
                    content.contains("@router.get") || content.contains("@router.post")) {
                return parser.parseFastApiFile(fileName, content);
            }
            return Collections.emptyList();
        }

        return Collections.emptyList();
    }

    /* ── Helpers ── */

    private boolean shouldSkip(String path) {
        String[] parts = path.split("[/\\\\]");
        for (String part : parts) {
            if (SKIP_DIRS.contains(part.toLowerCase())) return true;
        }
        return false;
    }

    private String shortName(String fullPath) {
        int slash = Math.max(fullPath.lastIndexOf('/'), fullPath.lastIndexOf('\\'));
        return slash >= 0 ? fullPath.substring(slash + 1) : fullPath;
    }

    private List<EndpointInfo> deduplicate(List<EndpointInfo> endpoints) {
        Set<String> seen = new LinkedHashSet<>();
        List<EndpointInfo> result = new ArrayList<>();
        for (EndpointInfo ep : endpoints) {
            String key = (ep.getMethod() + "|" + ep.getPath()).toLowerCase();
            if (seen.add(key)) {
                result.add(ep);
            }
        }
        return result;
    }
}