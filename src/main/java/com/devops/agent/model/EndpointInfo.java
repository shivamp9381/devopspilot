package com.devops.agent.model;

import java.util.ArrayList;
import java.util.List;

/**
 * Represents a single parsed API endpoint from any supported framework.
 */
public class EndpointInfo {

    private String method;          // GET, POST, PUT, DELETE, PATCH
    private String path;            // /users/{id}
    private String controllerName;  // UserController.java
    private String methodName;      // getUserById
    private String description;     // from Javadoc/comment if found
    private List<String> pathParams   = new ArrayList<>();
    private List<String> queryParams  = new ArrayList<>();
    private String requestBody;     // best-effort body description
    private String responseType;    // best-effort response type
    private String framework;       // Spring Boot | Express | Flask | FastAPI

    public EndpointInfo() {}

    /* ── Getters & Setters ── */

    public String getMethod() { return method; }
    public void setMethod(String method) { this.method = method; }

    public String getPath() { return path; }
    public void setPath(String path) { this.path = path; }

    public String getControllerName() { return controllerName; }
    public void setControllerName(String controllerName) { this.controllerName = controllerName; }

    public String getMethodName() { return methodName; }
    public void setMethodName(String methodName) { this.methodName = methodName; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public List<String> getPathParams() { return pathParams; }
    public void setPathParams(List<String> pathParams) { this.pathParams = pathParams; }

    public List<String> getQueryParams() { return queryParams; }
    public void setQueryParams(List<String> queryParams) { this.queryParams = queryParams; }

    public String getRequestBody() { return requestBody; }
    public void setRequestBody(String requestBody) { this.requestBody = requestBody; }

    public String getResponseType() { return responseType; }
    public void setResponseType(String responseType) { this.responseType = responseType; }

    public String getFramework() { return framework; }
    public void setFramework(String framework) { this.framework = framework; }
}