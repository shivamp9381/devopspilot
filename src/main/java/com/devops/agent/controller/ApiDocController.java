package com.devops.agent.controller;

import com.devops.agent.model.ApiDocResult;
import com.devops.agent.model.ProjectContext;
import com.devops.agent.model.RepoRequest;
import com.devops.agent.service.ApiDocumentationService;
import com.devops.agent.service.GitService;
import com.devops.agent.util.ProjectScanner;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * REST endpoints for the API Documentation Generator feature.
 *
 * POST /api/docs/repo   — scan a GitHub repo URL
 * POST /api/docs/upload — scan an uploaded ZIP file
 *
 * Follows the exact same pattern as ArchitectureController.
 */
@RestController
@RequestMapping("/api/docs")
public class ApiDocController {

    private static final Logger log =
            LoggerFactory.getLogger(ApiDocController.class);

    private final ApiDocumentationService apiDocService;
    private final GitService gitService;

    public ApiDocController(
            ApiDocumentationService apiDocService,
            GitService gitService
    ) {
        this.apiDocService = apiDocService;
        this.gitService    = gitService;
    }

    /* ── GitHub URL ─────────────────────────────────────── */

    @PostMapping("/repo")
    public ResponseEntity<?> docsFromRepo(
            @RequestBody RepoRequest request
    ) {
        if (request.getRepoUrl() == null || request.getRepoUrl().isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Repository URL is required"));
        }

        Path dir = null;

        try {
            log.info("[API-DOC] Cloning repo: {}", request.getRepoUrl());
            dir = gitService.cloneRepo(request.getRepoUrl());

            ProjectContext ctx = ProjectScanner.scan(dir);
            ApiDocResult   result = apiDocService.generate(ctx);

            log.info("[API-DOC] Complete: {} endpoints found", result.getTotalEndpoints());
            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            log.error("[API-DOC] Repo scan failed: {}", e.getMessage());
            return ResponseEntity.internalServerError()
                    .body(Map.of("error", "API doc generation failed: " + e.getMessage()));
        } finally {
            gitService.cleanup(dir);
        }
    }

    /* ── ZIP Upload ─────────────────────────────────────── */

    @PostMapping("/upload")
    public ResponseEntity<?> docsFromUpload(
            @RequestParam("file") MultipartFile file
    ) {
        Path temp = null;

        try {
            log.info("[API-DOC] Processing upload: {}", file.getOriginalFilename());
            temp = Files.createTempDirectory("apidoc-upload-");

            unzip(file.getInputStream(), temp);

            ProjectContext ctx    = ProjectScanner.scan(temp);
            ApiDocResult   result = apiDocService.generate(ctx);

            log.info("[API-DOC] Complete: {} endpoints found", result.getTotalEndpoints());
            return ResponseEntity.ok(result);

        } catch (Exception e) {
            log.error("[API-DOC] Upload scan failed: {}", e.getMessage());
            return ResponseEntity.internalServerError()
                    .body(Map.of("error", "API doc generation failed: " + e.getMessage()));
        } finally {
            gitService.cleanup(temp);
        }
    }

    /* ── ZIP helper ─────────────────────────────────────── */

    private void unzip(InputStream is, Path target) throws Exception {

        try (ZipInputStream zis = new ZipInputStream(is)) {

            ZipEntry entry;

            while ((entry = zis.getNextEntry()) != null) {

                Path newPath = target.resolve(entry.getName()).normalize();

                if (!newPath.startsWith(target)) {
                    // zip slip protection
                    zis.closeEntry();
                    continue;
                }

                if (entry.isDirectory()) {
                    Files.createDirectories(newPath);
                } else {
                    Files.createDirectories(newPath.getParent());
                    Files.copy(zis, newPath);
                }

                zis.closeEntry();
            }
        }
    }
}