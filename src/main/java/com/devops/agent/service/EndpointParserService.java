package com.devops.agent.service;

import com.devops.agent.model.EndpointInfo;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.regex.*;

/**
 * Parses source file content and extracts API endpoint definitions.
 *
 * Supported frameworks:
 *   - Spring Boot  (@RestController / @Controller)
 *   - Express.js   (app.get / router.post / etc.)
 *   - Flask        (@app.route / @blueprint.route)
 *   - FastAPI      (@app.get / @router.post / etc.)
 */
@Service
public class EndpointParserService {

    private static final Logger log =
            LoggerFactory.getLogger(EndpointParserService.class);

    // ── Spring Boot ────────────────────────────────────────────────────

    // Matches class-level @RequestMapping("...") or @RequestMapping(value = "...")
    private static final Pattern SPRING_CLASS_MAPPING = Pattern.compile(
            "@RequestMapping\\s*\\(\\s*(?:value\\s*=\\s*)?[\"']([^\"']+)[\"']",
            Pattern.MULTILINE
    );

    // Matches method-level mapping annotations
    // Groups: 1=method (Get/Post/Put/Delete/Patch/Request), 2=path
    private static final Pattern SPRING_METHOD_MAPPING = Pattern.compile(
            "@(Get|Post|Put|Delete|Patch|Request)Mapping\\s*\\(" +
                    "\\s*(?:value\\s*=\\s*|path\\s*=\\s*)?[\"']([^\"']+)[\"']",
            Pattern.MULTILINE
    );

    // @XxxMapping without explicit path (maps to class root)
    private static final Pattern SPRING_METHOD_MAPPING_NOPATH = Pattern.compile(
            "@(Get|Post|Put|Delete|Patch|Request)Mapping(?:\\s*\\(\\s*\\))?\\s*$",
            Pattern.MULTILINE
    );

    // Javadoc comment immediately before a method
    private static final Pattern JAVADOC = Pattern.compile(
            "/\\*\\*([\\s\\S]*?)\\*/\\s*(?:@[\\w()+\"',=\\s]*)?" +
                    "(?:public|protected|private)\\s+[\\w<>,\\[\\]]+\\s+(\\w+)\\s*\\(",
            Pattern.MULTILINE
    );

    // Method signature after mapping annotation
    private static final Pattern SPRING_METHOD_SIG = Pattern.compile(
            "(?:public|protected|private)\\s+[\\w<>,\\[\\]?]+\\s+(\\w+)\\s*\\("
    );

    // @PathVariable String id  OR  @PathVariable("id") String id
    private static final Pattern PATH_VAR = Pattern.compile(
            "@PathVariable(?:\\s*\\(\\s*(?:value\\s*=\\s*)?[\"'](\\w+)[\"']\\s*\\))?" +
                    "\\s+(?:\\w+\\s+)?(\\w+)"
    );

    // @RequestParam(required = false) String page  OR  @RequestParam String q
    private static final Pattern QUERY_PARAM = Pattern.compile(
            "@RequestParam(?:\\s*\\([^)]*\\))?\\s+(?:\\w+\\s+)?(\\w+)"
    );

    // @RequestBody SomeDto body
    private static final Pattern REQUEST_BODY_SPRING = Pattern.compile(
            "@RequestBody\\s+(\\w[\\w<>,\\s]*)\\s+(\\w+)"
    );

    // Return type from method signature
    private static final Pattern RETURN_TYPE = Pattern.compile(
            "(?:public|protected|private)\\s+([\\w<>,\\[\\]?]+)\\s+\\w+\\s*\\("
    );

    // ── Express.js ─────────────────────────────────────────────────────

    // app.get('/path', ...) | router.post('/path', ...) | express.Router().delete(...)
    private static final Pattern EXPRESS_ROUTE = Pattern.compile(
            "(?:app|router|server)\\.(get|post|put|delete|patch|all)\\s*\\(" +
                    "\\s*['\"`]([^'\"` ]+)['\"`]",
            Pattern.MULTILINE | Pattern.CASE_INSENSITIVE
    );

    // ── Flask ──────────────────────────────────────────────────────────

    // @app.route('/path', methods=['GET','POST']) or @blueprint.route(...)
    private static final Pattern FLASK_ROUTE = Pattern.compile(
            "@(?:app|\\w+)\\s*\\.\\s*route\\s*\\(\\s*['\"]([^'\"]+)['\"]" +
                    "(?:\\s*,\\s*methods\\s*=\\s*\\[([^\\]]+)\\])?",
            Pattern.MULTILINE
    );

    // FastAPI: @app.get('/path') @router.post('/path')
    private static final Pattern FASTAPI_ROUTE = Pattern.compile(
            "@(?:app|router)\\.(get|post|put|delete|patch)\\s*\\(\\s*['\"]([^'\"]+)['\"]",
            Pattern.MULTILINE
    );

    /* ════════════════════════════════════════════════════════
       PUBLIC ENTRY POINTS
    ════════════════════════════════════════════════════════ */

    /**
     * Parse a Spring Boot file. Returns list of endpoints found.
     * Never throws — partial results on parse error.
     */
    public List<EndpointInfo> parseSpringBootFile(
            String fileName,
            String content
    ) {
        List<EndpointInfo> endpoints = new ArrayList<>();

        try {
            // Skip if no controller annotation
            if (!content.contains("@RestController") &&
                    !content.contains("@Controller")) {
                return endpoints;
            }

            // Detect class-level base path
            String basePath = "";
            Matcher cm = SPRING_CLASS_MAPPING.matcher(content);
            if (cm.find()) {
                basePath = normalizePath(cm.group(1));
            }

            // Build javadoc map: methodName -> description
            Map<String, String> javadocMap = buildJavadocMap(content);

            // Find all method-level mappings
            Matcher mm = SPRING_METHOD_MAPPING.matcher(content);
            while (mm.find()) {
                try {
                    String httpMethod = resolveSpringMethod(mm.group(1));
                    String path       = normalizePath(basePath + "/" + mm.group(2));

                    // Get the code window AFTER this annotation (next ~600 chars)
                    int start = mm.end();
                    String window = content.substring(
                            start,
                            Math.min(start + 600, content.length())
                    );

                    EndpointInfo ep = buildSpringEndpoint(
                            httpMethod, path, fileName, window, javadocMap
                    );
                    endpoints.add(ep);

                } catch (Exception e) {
                    log.debug("[PARSER] Spring method parse error in {}: {}", fileName, e.getMessage());
                }
            }

        } catch (Exception e) {
            log.warn("[PARSER] Failed parsing Spring file {}: {}", fileName, e.getMessage());
        }

        return endpoints;
    }

    /**
     * Parse an Express.js file.
     */
    public List<EndpointInfo> parseExpressFile(
            String fileName,
            String content
    ) {
        List<EndpointInfo> endpoints = new ArrayList<>();

        try {
            Matcher m = EXPRESS_ROUTE.matcher(content);
            while (m.find()) {
                try {
                    EndpointInfo ep = new EndpointInfo();
                    ep.setMethod(m.group(1).toUpperCase());
                    ep.setPath(m.group(2));
                    ep.setControllerName(fileName);
                    ep.setFramework("Express.js");

                    // Extract path params from {:param} pattern
                    ep.setPathParams(extractExpressPathParams(m.group(2)));

                    // Try to get method name from surrounding code
                    int start = m.end();
                    String window = content.substring(
                            start,
                            Math.min(start + 300, content.length())
                    );
                    ep.setMethodName(extractExpressHandlerName(window));

                    // Extract comment above route
                    int lineStart = content.lastIndexOf("\n", m.start());
                    if (lineStart > 0) {
                        String above = content.substring(
                                Math.max(0, lineStart - 200),
                                lineStart
                        );
                        ep.setDescription(extractJsComment(above));
                    }

                    endpoints.add(ep);

                } catch (Exception e) {
                    log.debug("[PARSER] Express route parse error: {}", e.getMessage());
                }
            }
        } catch (Exception e) {
            log.warn("[PARSER] Failed parsing Express file {}: {}", fileName, e.getMessage());
        }

        return endpoints;
    }

    /**
     * Parse a Flask file.
     */
    public List<EndpointInfo> parseFlaskFile(
            String fileName,
            String content
    ) {
        List<EndpointInfo> endpoints = new ArrayList<>();

        try {
            Matcher m = FLASK_ROUTE.matcher(content);
            while (m.find()) {
                try {
                    String path    = m.group(1);
                    String methods = m.group(2); // may be null

                    List<String> httpMethods = new ArrayList<>();
                    if (methods != null) {
                        for (String meth : methods.split(",")) {
                            httpMethods.add(meth.trim()
                                    .replace("'", "")
                                    .replace("\"", "")
                                    .toUpperCase());
                        }
                    } else {
                        httpMethods.add("GET"); // Flask default
                    }

                    // Get function name
                    int start = m.end();
                    String window = content.substring(
                            start,
                            Math.min(start + 200, content.length())
                    );
                    String fnName = extractPythonFunctionName(window);

                    for (String meth : httpMethods) {
                        EndpointInfo ep = new EndpointInfo();
                        ep.setMethod(meth);
                        ep.setPath(path);
                        ep.setControllerName(fileName);
                        ep.setMethodName(fnName);
                        ep.setFramework("Flask");
                        ep.setPathParams(extractFlaskPathParams(path));
                        endpoints.add(ep);
                    }

                } catch (Exception e) {
                    log.debug("[PARSER] Flask route parse error: {}", e.getMessage());
                }
            }
        } catch (Exception e) {
            log.warn("[PARSER] Failed parsing Flask file {}: {}", fileName, e.getMessage());
        }

        return endpoints;
    }

    /**
     * Parse a FastAPI file.
     */
    public List<EndpointInfo> parseFastApiFile(
            String fileName,
            String content
    ) {
        List<EndpointInfo> endpoints = new ArrayList<>();

        try {
            Matcher m = FASTAPI_ROUTE.matcher(content);
            while (m.find()) {
                try {
                    EndpointInfo ep = new EndpointInfo();
                    ep.setMethod(m.group(1).toUpperCase());
                    ep.setPath(m.group(2));
                    ep.setControllerName(fileName);
                    ep.setFramework("FastAPI");

                    int start = m.end();
                    String window = content.substring(
                            start,
                            Math.min(start + 300, content.length())
                    );
                    ep.setMethodName(extractPythonFunctionName(window));
                    ep.setPathParams(extractFlaskPathParams(m.group(2)));

                    endpoints.add(ep);

                } catch (Exception e) {
                    log.debug("[PARSER] FastAPI route parse error: {}", e.getMessage());
                }
            }
        } catch (Exception e) {
            log.warn("[PARSER] Failed parsing FastAPI file {}: {}", fileName, e.getMessage());
        }

        return endpoints;
    }

    /* ════════════════════════════════════════════════════════
       PRIVATE HELPERS — SPRING BOOT
    ════════════════════════════════════════════════════════ */

    private EndpointInfo buildSpringEndpoint(
            String method,
            String path,
            String fileName,
            String window,
            Map<String, String> javadocMap
    ) {
        EndpointInfo ep = new EndpointInfo();
        ep.setMethod(method);
        ep.setPath(path);
        ep.setControllerName(fileName);
        ep.setFramework("Spring Boot");

        // Method name
        Matcher sm = SPRING_METHOD_SIG.matcher(window);
        if (sm.find()) {
            String methodName = sm.group(1);
            ep.setMethodName(methodName);
            ep.setDescription(javadocMap.getOrDefault(methodName, ""));

            // Look at ~400 chars of method body for params
            int bodyStart = window.indexOf("{");
            String body = bodyStart > 0
                    ? window.substring(0, Math.min(bodyStart + 400, window.length()))
                    : window.substring(0, Math.min(400, window.length()));

            // Path params
            List<String> pathParams = new ArrayList<>();
            Matcher pv = PATH_VAR.matcher(body);
            while (pv.find()) {
                String name = pv.group(1) != null ? pv.group(1) : pv.group(2);
                if (name != null && !pathParams.contains(name)) {
                    pathParams.add(name);
                }
            }
            ep.setPathParams(pathParams);

            // Query params
            List<String> queryParams = new ArrayList<>();
            Matcher qp = QUERY_PARAM.matcher(body);
            while (qp.find()) {
                String name = qp.group(1);
                if (name != null && !queryParams.contains(name)) {
                    queryParams.add(name);
                }
            }
            ep.setQueryParams(queryParams);

            // Request body
            Matcher rb = REQUEST_BODY_SPRING.matcher(body);
            if (rb.find()) {
                ep.setRequestBody(rb.group(1).trim());
            }

            // Return type
            Matcher rt = RETURN_TYPE.matcher(window);
            if (rt.find()) {
                ep.setResponseType(rt.group(1).trim());
            }
        }

        // Extract path params from the URL pattern itself as fallback
        if (ep.getPathParams().isEmpty()) {
            ep.setPathParams(extractSpringPathParams(path));
        }

        return ep;
    }

    private Map<String, String> buildJavadocMap(String content) {
        Map<String, String> map = new HashMap<>();
        try {
            Matcher m = JAVADOC.matcher(content);
            while (m.find()) {
                String doc      = m.group(1).replaceAll("\\*", "").trim();
                String methodNm = m.group(2);
                // Take first non-empty line as description
                String desc = Arrays.stream(doc.split("\n"))
                        .map(String::trim)
                        .filter(s -> !s.isEmpty() && !s.startsWith("@"))
                        .findFirst()
                        .orElse("");
                map.put(methodNm, desc);
            }
        } catch (Exception ignored) {}
        return map;
    }

    private String resolveSpringMethod(String annotation) {
        return switch (annotation.toLowerCase()) {
            case "get"     -> "GET";
            case "post"    -> "POST";
            case "put"     -> "PUT";
            case "delete"  -> "DELETE";
            case "patch"   -> "PATCH";
            default        -> "GET"; // RequestMapping defaults to GET if no method set
        };
    }

    private List<String> extractSpringPathParams(String path) {
        List<String> params = new ArrayList<>();
        Matcher m = Pattern.compile("\\{(\\w+)}").matcher(path);
        while (m.find()) params.add(m.group(1));
        return params;
    }

    /* ════════════════════════════════════════════════════════
       PRIVATE HELPERS — EXPRESS
    ════════════════════════════════════════════════════════ */

    private List<String> extractExpressPathParams(String path) {
        List<String> params = new ArrayList<>();
        Matcher m = Pattern.compile(":([\\w]+)").matcher(path);
        while (m.find()) params.add(m.group(1));
        return params;
    }

    private String extractExpressHandlerName(String window) {
        // async function handleFoo( OR (req, res) => OR function foo(
        Matcher m = Pattern.compile(
                "(?:async\\s+)?function\\s+(\\w+)\\s*\\(|" +
                        "(?:const|let|var)\\s+(\\w+)\\s*=\\s*(?:async\\s*)?(?:function|\\()"
        ).matcher(window);
        if (m.find()) {
            return m.group(1) != null ? m.group(1) : m.group(2);
        }
        return "";
    }

    private String extractJsComment(String above) {
        // // single line comment
        Matcher m = Pattern.compile("//\\s*(.+)$", Pattern.MULTILINE).matcher(above);
        String last = "";
        while (m.find()) last = m.group(1).trim();
        if (!last.isEmpty()) return last;

        // /* block comment */
        Matcher bm = Pattern.compile("/\\*+([^*]|\\*(?!/))*\\*/").matcher(above);
        if (bm.find()) {
            return bm.group().replaceAll("/\\*+|\\*+/|\\*", "").trim()
                    .replaceAll("\\s+", " ");
        }
        return "";
    }

    /* ════════════════════════════════════════════════════════
       PRIVATE HELPERS — PYTHON
    ════════════════════════════════════════════════════════ */

    private String extractPythonFunctionName(String window) {
        Matcher m = Pattern.compile("def\\s+(\\w+)\\s*\\(").matcher(window);
        return m.find() ? m.group(1) : "";
    }

    private List<String> extractFlaskPathParams(String path) {
        // Flask: <param> or <type:param>
        List<String> params = new ArrayList<>();
        Matcher m = Pattern.compile("<(?:\\w+:)?(\\w+)>").matcher(path);
        while (m.find()) params.add(m.group(1));
        // Also {param} style (FastAPI)
        Matcher m2 = Pattern.compile("\\{(\\w+)}").matcher(path);
        while (m2.find()) params.add(m2.group(1));
        return params;
    }

    /* ════════════════════════════════════════════════════════
       UTILITIES
    ════════════════════════════════════════════════════════ */

    private String normalizePath(String path) {
        if (path == null) return "/";
        path = path.trim();
        if (!path.startsWith("/")) path = "/" + path;
        // Remove duplicate slashes
        path = path.replaceAll("/+", "/");
        // Remove trailing slash unless root
        if (path.length() > 1 && path.endsWith("/")) {
            path = path.substring(0, path.length() - 1);
        }
        return path;
    }
}