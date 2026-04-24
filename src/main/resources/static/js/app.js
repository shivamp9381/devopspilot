//let latestData    = {};
//let latestApiDocs = {};   // stores last API doc result for downloads
//let currentMode   = "repo";
//
///* ══════════════════════════════════════════════
//   INIT
//══════════════════════════════════════════════ */
//document.addEventListener("DOMContentLoaded", () => {
//    loadTheme();
//    syncThemeIcons();
//});
//
///* ══════════════════════════════════════════════
//   INPUT MODE SWITCHING
//══════════════════════════════════════════════ */
//function setInputMode(mode) {
//    currentMode = mode;
//
//    document.querySelectorAll(".input-tab").forEach(t => {
//        t.classList.toggle("active", t.dataset.mode === mode);
//    });
//
//    document.querySelectorAll(".input-mode").forEach(m => {
//        m.classList.toggle("active", m.id === "mode-" + mode);
//    });
//
//    document.querySelectorAll(".nav-item").forEach(n => {
//        n.classList.toggle("active", n.dataset.tab === mode);
//    });
//
//    hideAllResults();
//}
//
///* ══════════════════════════════════════════════
//   SIDEBAR NAV
//══════════════════════════════════════════════ */
//function switchTab(tab) {
//    setInputMode(tab);
//    closeSidebar();
//    document.getElementById("heroSection").scrollIntoView({ behavior: "smooth" });
//}
//
///* ══════════════════════════════════════════════
//   SIDEBAR MOBILE
//══════════════════════════════════════════════ */
//function openSidebar() {
//    document.getElementById("sidebar").classList.add("open");
//    document.getElementById("sidebarOverlay").classList.add("open");
//}
//
//function closeSidebar() {
//    document.getElementById("sidebar").classList.remove("open");
//    document.getElementById("sidebarOverlay").classList.remove("open");
//}
//
///* ══════════════════════════════════════════════
//   NEW ANALYSIS
//══════════════════════════════════════════════ */
//function startNewAnalysis() {
//    hideAllResults();
//    document.getElementById("repoUrl").value        = "";
//    document.getElementById("diagramRepoUrl").value = "";
//    document.getElementById("apiDocsRepoUrl").value = "";
//    document.getElementById("errorText").value       = "";
//    document.getElementById("debugOutput").textContent = "";
//    setInputMode("repo");
//    document.getElementById("heroSection").scrollIntoView({ behavior: "smooth" });
//    closeSidebar();
//}
//
//function hideAllResults() {
//    document.getElementById("results").classList.add("hidden");
//    document.getElementById("debugResultSection").classList.add("hidden");
//    document.getElementById("diagramResult").classList.add("hidden");
//    document.getElementById("apiDocsResult").classList.add("hidden");
//}
//
///* ══════════════════════════════════════════════
//   FILL SUGGESTION
//══════════════════════════════════════════════ */
//function fillSuggestion(mode, value) {
//    setInputMode(mode);
//    if (mode === "repo")    document.getElementById("repoUrl").value = value;
//    if (mode === "diagram") document.getElementById("diagramRepoUrl").value = value;
//    if (mode === "apidocs") document.getElementById("apiDocsRepoUrl").value = value;
//}
//
///* ══════════════════════════════════════════════
//   REPO ANALYZE — original API preserved
//══════════════════════════════════════════════ */
//async function handleRepoSubmit(e) {
//    e.preventDefault();
//
//    const btn = document.getElementById("repoBtn");
//    setLoading(btn, true);
//    hideAllResults();
//
//    try {
//        const repoUrl = document.getElementById("repoUrl").value.trim();
//
//        const res = await fetch("/api/analyze/repo", {
//            method: "POST",
//            headers: { "Content-Type": "application/json" },
//            body: JSON.stringify({ repoUrl })
//        });
//
//        const data = await res.json();
//
//        if (!res.ok) {
//            showToast("❌ " + (data.error || "Analysis failed"));
//            return;
//        }
//
//        render(data);
//
//    } catch (err) {
//        showToast("❌ Analysis failed. Check your URL.");
//    }
//
//    setLoading(btn, false);
//}
//
///* ══════════════════════════════════════════════
//   ZIP UPLOAD — original API preserved
//══════════════════════════════════════════════ */
//async function handleUploadSubmit(e) {
//    e.preventDefault();
//
//    const btn = document.getElementById("uploadBtn");
//    setLoading(btn, true);
//    hideAllResults();
//
//    try {
//        const file = document.getElementById("zipFile").files[0];
//        const fd   = new FormData();
//        fd.append("file", file);
//
//        const res = await fetch("/api/analyze/upload", {
//            method: "POST",
//            body: fd
//        });
//
//        const data = await res.json();
//
//        if (!res.ok) {
//            showToast("❌ " + (data.error || "Upload failed"));
//            return;
//        }
//
//        render(data);
//
//    } catch (err) {
//        showToast("❌ Upload failed.");
//    }
//
//    setLoading(btn, false);
//}
//
///* ══════════════════════════════════════════════
//   DEBUG ERROR — original API preserved
//══════════════════════════════════════════════ */
//async function handleDebugSubmit() {
//    const btn   = document.querySelector(".debug-submit-btn");
//    const error = document.getElementById("errorText").value.trim();
//
//    if (!error) { showToast("Please paste an error first"); return; }
//
//    setLoading(btn, true);
//    hideAllResults();
//
//    try {
//        const res = await fetch("/api/debug", {
//            method: "POST",
//            headers: { "Content-Type": "application/json" },
//            body: JSON.stringify({ error })
//        });
//
//        const txt = await res.text();
//
//        document.getElementById("debugOutput").textContent = txt;
//        document.getElementById("debugResultSection").classList.remove("hidden");
//        document.getElementById("debugResultSection")
//                .scrollIntoView({ behavior: "smooth", block: "start" });
//
//    } catch (err) {
//        showToast("❌ Debug request failed.");
//    }
//
//    setLoading(btn, false);
//}
//
//// legacy onclick="debugError()" compatibility
//async function debugError() { await handleDebugSubmit(); }
//
///* ══════════════════════════════════════════════
//   ARCHITECTURE DIAGRAM — original API preserved
//══════════════════════════════════════════════ */
//async function handleDiagramSubmit(e) {
//    e.preventDefault();
//
//    const btn              = document.getElementById("diagramBtn");
//    const diagramResult    = document.getElementById("diagramResult");
//    const diagramError     = document.getElementById("diagramError");
//    const diagramMeta      = document.getElementById("diagramMeta");
//    const diagramContainer = document.getElementById("diagramContainer");
//    const diagramSource    = document.getElementById("diagramSource");
//
//    setLoading(btn, true);
//    hideAllResults();
//    diagramError.classList.add("hidden");
//
//    try {
//        const repoUrl = document.getElementById("diagramRepoUrl").value.trim();
//
//        const res = await fetch("/api/diagram/repo", {
//            method: "POST",
//            headers: { "Content-Type": "application/json" },
//            body: JSON.stringify({ repoUrl })
//        });
//
//        const data = await res.json();
//
//        if (!res.ok) {
//            diagramError.textContent = data.error || "Diagram generation failed";
//            diagramError.classList.remove("hidden");
//            diagramResult.classList.remove("hidden");
//            return;
//        }
//
//        diagramMeta.textContent =
//            (data.projectType || "Unknown") +
//            (data.services && data.services.length > 0
//                ? " · " + data.services.join(", ")
//                : "");
//
//        diagramSource.textContent = data.mermaid;
//
//        await renderMermaid(diagramContainer, data.mermaid);
//
//        diagramResult.classList.remove("hidden");
//        diagramResult.scrollIntoView({ behavior: "smooth", block: "start" });
//
//    } catch (err) {
//        showToast("❌ Diagram generation failed: " + err.message);
//    }
//
//    setLoading(btn, false);
//}
//
///* ══════════════════════════════════════════════
//   API DOCS — new feature
//══════════════════════════════════════════════ */
//async function handleApiDocsSubmit(e) {
//    e.preventDefault();
//
//    const btn           = document.getElementById("apiDocsBtn");
//    const resultSection = document.getElementById("apiDocsResult");
//
//    setLoading(btn, true);
//    hideAllResults();
//
//    try {
//        const repoUrl = document.getElementById("apiDocsRepoUrl").value.trim();
//
//        const res = await fetch("/api/docs/repo", {
//            method: "POST",
//            headers: { "Content-Type": "application/json" },
//            body: JSON.stringify({ repoUrl })
//        });
//
//        const data = await res.json();
//
//        if (!res.ok) {
//            showToast("❌ " + (data.error || "API doc generation failed"));
//            return;
//        }
//
//        renderApiDocs(data);
//
//    } catch (err) {
//        showToast("❌ API doc generation failed: " + err.message);
//    }
//
//    setLoading(btn, false);
//}
//
///* ── Render API docs result ── */
//function renderApiDocs(data) {
//    latestApiDocs = data;
//
//    // Summary
//    document.getElementById("apiDocsStackBadge").textContent =
//        data.projectType || "Unknown";
//    document.getElementById("apiDocsMeta").textContent =
//        "DevOpsPilot AI · " + (data.totalEndpoints || 0) + " endpoints found";
//    document.getElementById("apiDocsEndpointCount").textContent =
//        data.totalEndpoints || 0;
//    document.getElementById("apiDocsProjectType").textContent =
//        data.projectType || "—";
//    document.getElementById("apiDocsBaseUrl").textContent =
//        data.baseUrl || "—";
//
//    // Warnings
//    const warningsBanner = document.getElementById("apiDocsWarnings");
//    if (data.warnings && data.warnings.length > 0) {
//        warningsBanner.textContent =
//            "⚠️ " + data.warnings.join(" · ");
//        warningsBanner.classList.remove("hidden");
//    } else {
//        warningsBanner.classList.add("hidden");
//    }
//
//    // Markdown
//    document.getElementById("apiDocsMarkdown").textContent =
//        data.markdownDoc || "";
//
//    // Endpoint accordions
//    const container = document.getElementById("apiDocsAccordions");
//    container.innerHTML = "";
//
//    if (!data.endpoints || data.endpoints.length === 0) {
//        container.innerHTML = `
//            <div class="apidocs-empty">
//                <div class="apidocs-empty-icon">🔍</div>
//                No API endpoints detected in this repository.<br/>
//                <small>Ensure controller/route files are included and not in ignored directories.</small>
//            </div>`;
//    } else {
//        // Group by controller
//        const grouped = groupByController(data.endpoints);
//
//        let accIndex = 0;
//        for (const [controller, eps] of Object.entries(grouped)) {
//            const accId = "acc-apidoc-" + accIndex++;
//            const acc   = buildControllerAccordion(accId, controller, eps);
//            container.appendChild(acc);
//        }
//
//        // Open first accordion
//        const first = container.querySelector(".accordion");
//        if (first) first.classList.add("open");
//    }
//
//    // Show section and scroll
//    document.getElementById("apiDocsResult").classList.remove("hidden");
//    document.getElementById("apiDocsResult")
//            .scrollIntoView({ behavior: "smooth", block: "start" });
//}
//
//function groupByController(endpoints) {
//    const map = {};
//    for (const ep of endpoints) {
//        const key = ep.controllerName || "Unknown";
//        if (!map[key]) map[key] = [];
//        map[key].push(ep);
//    }
//    return map;
//}
//
//function buildControllerAccordion(accId, controller, endpoints) {
//    const acc = document.createElement("div");
//    acc.className = "accordion";
//    acc.id = accId;
//
//    // Header
//    const header = document.createElement("button");
//    header.className = "accordion-header";
//    header.onclick = () => toggleAccordion(accId);
//    header.innerHTML = `
//        <span class="acc-icon">📂</span>
//        <span class="acc-title">${escHtml(controller)}</span>
//        <span class="acc-badge">${endpoints.length} endpoint${endpoints.length !== 1 ? "s" : ""}</span>
//        <span class="acc-arrow">›</span>`;
//
//    // Body
//    const body = document.createElement("div");
//    body.className = "accordion-body";
//
//    for (const ep of endpoints) {
//        body.appendChild(buildEndpointCard(ep));
//    }
//
//    acc.appendChild(header);
//    acc.appendChild(body);
//    return acc;
//}
//
//function buildEndpointCard(ep) {
//    const card = document.createElement("div");
//    card.className = "endpoint-card";
//
//    const method = (ep.method || "GET").toUpperCase();
//
//    // Path row
//    let html = `
//        <div class="endpoint-path-row">
//            <span class="method-badge method-${escHtml(method)}">${escHtml(method)}</span>
//            <span class="endpoint-path">${escHtml(ep.path || "/")}</span>`;
//
//    if (ep.methodName) {
//        html += `<span class="endpoint-handler">${escHtml(ep.methodName)}()</span>`;
//    }
//    html += `</div>`;
//
//    // Description
//    if (ep.description) {
//        html += `<div class="endpoint-desc">${escHtml(ep.description)}</div>`;
//    }
//
//    // Path params
//    if (ep.pathParams && ep.pathParams.length > 0) {
//        html += `<table class="param-table">
//            <tr><th>Parameter</th><th>Location</th><th>Required</th></tr>`;
//        for (const p of ep.pathParams) {
//            html += `<tr>
//                <td><code>${escHtml(p)}</code></td>
//                <td><span class="param-label param-path">path</span></td>
//                <td><span class="param-label param-required">required</span></td>
//            </tr>`;
//        }
//        html += `</table>`;
//    }
//
//    // Query params
//    if (ep.queryParams && ep.queryParams.length > 0) {
//        html += `<table class="param-table">
//            <tr><th>Query Param</th><th>Location</th><th>Required</th></tr>`;
//        for (const q of ep.queryParams) {
//            html += `<tr>
//                <td><code>${escHtml(q)}</code></td>
//                <td><span class="param-label param-query">query</span></td>
//                <td><span class="param-label param-optional">optional</span></td>
//            </tr>`;
//        }
//        html += `</table>`;
//    }
//
//    // Request body
//    if (ep.requestBody) {
//        html += `<div style="margin-top:8px;font-size:12.5px;">
//            <span class="param-label param-body">Body</span>
//            <code style="margin-left:8px;font-size:12px;">${escHtml(ep.requestBody)}</code>
//        </div>`;
//    }
//
//    // Response
//    const statusCode = inferStatusCode(method);
//    const responseText = ep.responseType
//            ? `${statusCode} — ${escHtml(ep.responseType)}`
//            : `${statusCode} OK`;
//    html += `<div style="margin-top:10px;">
//        <span class="response-chip">✅ ${escHtml(responseText)}</span>
//    </div>`;
//
//    card.innerHTML = html;
//    return card;
//}
//
//function inferStatusCode(method) {
//    switch ((method || "").toUpperCase()) {
//        case "POST":   return "201";
//        case "DELETE": return "204";
//        default:       return "200";
//    }
//}
//
///* ── API Docs downloads ── */
//function downloadApiDocs(format) {
//    if (!latestApiDocs) { showToast("No API docs to download"); return; }
//
//    let content, fileName, type;
//
//    if (format === "json") {
//        content  = latestApiDocs.jsonDoc || "{}";
//        fileName = "api-documentation.json";
//        type     = "application/json";
//    } else {
//        content  = latestApiDocs.markdownDoc || "";
//        fileName = "api-documentation.md";
//        type     = "text/markdown";
//    }
//
//    const blob = new Blob([content], { type });
//    const a    = document.createElement("a");
//    a.href     = URL.createObjectURL(blob);
//    a.download = fileName;
//    a.click();
//}
//
///* ══════════════════════════════════════════════
//   MERMAID RENDERER
//══════════════════════════════════════════════ */
//async function renderMermaid(container, mermaidCode) {
//
//    if (typeof mermaid === "undefined") {
//        await loadScript("https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js");
//    }
//
//    mermaid.initialize({
//        startOnLoad: false,
//        theme: document.body.classList.contains("light") ? "default" : "dark",
//        flowchart: { curve: "basis", padding: 20 },
//        themeVariables: {
//            primaryColor:        "#6366f1",
//            primaryTextColor:    "#ffffff",
//            primaryBorderColor:  "#8b5cf6",
//            lineColor:           "#8b5cf6",
//            secondaryColor:      "#111827",
//            tertiaryColor:       "#111827",
//            background:          "#0B1120",
//            mainBkg:             "#111827",
//            nodeBorder:          "#6366f1",
//            clusterBkg:          "#1a2236",
//            titleColor:          "#f1f5f9",
//            edgeLabelBackground: "#111827",
//            fontFamily:          "Inter, sans-serif"
//        }
//    });
//
//    try {
//        const id         = "mermaid-" + Date.now();
//        const { svg }    = await mermaid.render(id, mermaidCode);
//        container.innerHTML = svg;
//
//        const svgEl = container.querySelector("svg");
//        if (svgEl) {
//            svgEl.style.maxWidth = "100%";
//            svgEl.style.height   = "auto";
//        }
//
//    } catch (err) {
//        container.innerHTML = `
//            <div style="color:#f87171;text-align:center;padding:32px;font-size:14px;">
//                ⚠️ Could not render diagram<br/>
//                <small style="color:#94a3b8;">${err.message}</small>
//            </div>`;
//        console.error("Mermaid error:", err);
//    }
//}
//
//function loadScript(src) {
//    return new Promise((resolve, reject) => {
//        const s   = document.createElement("script");
//        s.src     = src;
//        s.onload  = resolve;
//        s.onerror = reject;
//        document.head.appendChild(s);
//    });
//}
//
///* ══════════════════════════════════════════════
//   RENDER ANALYSIS RESULTS — original preserved
//══════════════════════════════════════════════ */
//function render(data) {
//
//    latestData = data;
//
//    const stackText = data.stack || "Detected Stack";
//    document.getElementById("stackBadge").textContent  = stackText;
//    document.getElementById("stackSummary").textContent = stackText;
//
//    document.getElementById("security").textContent =
//        (data.securityStatus || "") + " (" + (data.securityScore || 0) + "/100)";
//
//    setText("readme",          data.readme);
//    setText("dockerfile",      data.dockerfile);
//    setText("compose",         data.compose);
//    setText("env",             data.env);
//    setText("githubActions",   data.githubActions);
//    setText("deploySteps",     data.deploySteps);
//    setText("repoExplanation", data.repoExplanation);
//
//    const section = document.getElementById("results");
//    section.classList.remove("hidden");
//
//    const first = document.querySelector("#accordions .accordion");
//    if (first && !first.classList.contains("open")) first.classList.add("open");
//
//    section.scrollIntoView({ behavior: "smooth", block: "start" });
//}
//
//function setText(id, value) {
//    const el = document.getElementById(id);
//    if (el) el.textContent = value || "";
//}
//
///* ══════════════════════════════════════════════
//   LOADING
//══════════════════════════════════════════════ */
//function setLoading(button, loading) {
//    if (!button) return;
//    const text    = button.querySelector(".btn-text");
//    const spinner = button.querySelector(".spinner");
//    button.disabled = loading;
//    if (text)    text.classList.toggle("hidden", loading);
//    if (spinner) spinner.classList.toggle("hidden", !loading);
//}
//
///* ══════════════════════════════════════════════
//   THEME
//══════════════════════════════════════════════ */
//function toggleTheme() {
//    document.body.classList.toggle("light");
//    const mode = document.body.classList.contains("light") ? "light" : "dark";
//    localStorage.setItem("theme", mode);
//    syncThemeIcons();
//}
//
//function loadTheme() {
//    if (localStorage.getItem("theme") === "light") {
//        document.body.classList.add("light");
//    }
//}
//
//function syncThemeIcons() {
//    const icon = document.body.classList.contains("light") ? "☀️" : "🌙";
//    const a = document.getElementById("themeIcon");
//    const b = document.getElementById("themeIconMobile");
//    if (a) a.textContent = icon;
//    if (b) b.textContent = icon;
//}
//
///* ══════════════════════════════════════════════
//   COPY
//══════════════════════════════════════════════ */
//function copyCode(id) {
//    const el = document.getElementById(id);
//    if (!el) return;
//    navigator.clipboard.writeText(el.textContent)
//        .then(() => showToast("✅ Copied to clipboard"));
//}
//
///* ══════════════════════════════════════════════
//   DOWNLOADS — original preserved exactly
//══════════════════════════════════════════════ */
//function downloadSingle(fileName, id) {
//    const text = document.getElementById(id).textContent;
//    const blob = new Blob([text], { type: "text/plain" });
//    const a    = document.createElement("a");
//    a.href     = URL.createObjectURL(blob);
//    a.download = fileName;
//    a.click();
//}
//
//function downloadDiagram() {
//    const svg = document.querySelector("#diagramContainer svg");
//    if (!svg) { showToast("No diagram to download"); return; }
//    const blob = new Blob([svg.outerHTML], { type: "image/svg+xml" });
//    const a    = document.createElement("a");
//    a.href     = URL.createObjectURL(blob);
//    a.download = "architecture-diagram.svg";
//    a.click();
//}
//
//function downloadZip() {
//    let content = "";
//    content += "README.md\n\n"           + (latestData.readme          || "") + "\n\n";
//    content += "Dockerfile\n\n"          + (latestData.dockerfile       || "") + "\n\n";
//    content += "docker-compose.yml\n\n"  + (latestData.compose          || "") + "\n\n";
//    content += ".env.example\n\n"        + (latestData.env              || "") + "\n\n";
//    content += "deploy.yml\n\n"          + (latestData.githubActions    || "") + "\n\n";
//    content += "repo-explanation.md\n\n" + (latestData.repoExplanation  || "") + "\n\n";
//    const blob = new Blob([content], { type: "text/plain" });
//    const a    = document.createElement("a");
//    a.href     = URL.createObjectURL(blob);
//    a.download = "devops-assets.txt";
//    a.click();
//}
//
///* ══════════════════════════════════════════════
//   FILE LABEL
//══════════════════════════════════════════════ */
//function updateFileLabel(input) {
//    const label = document.querySelector(".file-label-text");
//    if (label && input.files[0]) label.textContent = "📁 " + input.files[0].name;
//}
//
///* ══════════════════════════════════════════════
//   TOAST
//══════════════════════════════════════════════ */
//function showToast(msg) {
//    const existing = document.querySelector(".toast");
//    if (existing) existing.remove();
//
//    const toast = document.createElement("div");
//    toast.className   = "toast";
//    toast.textContent = msg;
//    document.body.appendChild(toast);
//
//    setTimeout(() => {
//        toast.style.opacity    = "0";
//        toast.style.transition = "opacity 0.4s";
//        setTimeout(() => toast.remove(), 400);
//    }, 2800);
//}
//
///* ══════════════════════════════════════════════
//   UTILITY
//══════════════════════════════════════════════ */
//function escHtml(str) {
//    if (!str) return "";
//    return String(str)
//        .replace(/&/g, "&amp;")
//        .replace(/</g, "&lt;")
//        .replace(/>/g, "&gt;")
//        .replace(/"/g, "&quot;");
//}


let latestData    = {};
let latestApiDocs = {};
let currentMode   = "repo";

/* ══════════════════════════════════════════════
   INIT
══════════════════════════════════════════════ */
document.addEventListener("DOMContentLoaded", () => {
    loadTheme();
    syncThemeIcons();
});

/* ══════════════════════════════════════════════
   INPUT MODE SWITCHING
══════════════════════════════════════════════ */
function setInputMode(mode) {
    currentMode = mode;

    document.querySelectorAll(".input-tab").forEach(t => {
        t.classList.toggle("active", t.dataset.mode === mode);
    });

    document.querySelectorAll(".input-mode").forEach(m => {
        m.classList.toggle("active", m.id === "mode-" + mode);
    });

    document.querySelectorAll(".nav-item").forEach(n => {
        n.classList.toggle("active", n.dataset.tab === mode);
    });

    hideAllResults();
}

/* ══════════════════════════════════════════════
   SIDEBAR NAV
══════════════════════════════════════════════ */
function switchTab(tab) {
    setInputMode(tab);
    if (typeof Sidebar !== 'undefined') Sidebar.close();
    document.getElementById("heroSection").scrollIntoView({ behavior: "smooth" });
}

/* ══════════════════════════════════════════════
   SIDEBAR MOBILE (legacy compat)
══════════════════════════════════════════════ */
function openSidebar()  { if (typeof Sidebar !== 'undefined') Sidebar.open();  }
function closeSidebar() { if (typeof Sidebar !== 'undefined') Sidebar.close(); }

/* ══════════════════════════════════════════════
   NEW ANALYSIS
══════════════════════════════════════════════ */
function startNewAnalysis() {
    hideAllResults();
    const ids = ["repoUrl","diagramRepoUrl","apiDocsRepoUrl","errorText"];
    ids.forEach(id => { const e = document.getElementById(id); if (e) e.value = ""; });
    const dbg = document.getElementById("debugOutput");
    if (dbg) dbg.textContent = "";
    setInputMode("repo");
    document.getElementById("heroSection").scrollIntoView({ behavior: "smooth" });
    if (typeof Sidebar !== 'undefined') Sidebar.close();
}

function hideAllResults() {
    ["results","debugResultSection","diagramResult","apiDocsResult"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add("hidden");
    });
}

/* ══════════════════════════════════════════════
   FILL SUGGESTION
══════════════════════════════════════════════ */
function fillSuggestion(mode, value) {
    setInputMode(mode);
    if (mode === "repo")    document.getElementById("repoUrl").value = value;
    if (mode === "diagram") document.getElementById("diagramRepoUrl").value = value;
    if (mode === "apidocs") document.getElementById("apiDocsRepoUrl").value = value;
}

/* ══════════════════════════════════════════════
   REPO ANALYZE
══════════════════════════════════════════════ */
async function handleRepoSubmit(e) {
    e.preventDefault();

    const btn = document.getElementById("repoBtn");
    setLoading(btn, true);
    hideAllResults();

    try {
        const repoUrl = document.getElementById("repoUrl").value.trim();

        const res = await fetch("/api/analyze/repo", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ repoUrl })
        });

        const data = await res.json();

        if (!res.ok) {
            showToast("❌ " + (data.error || "Analysis failed"));
            return;
        }

        render(data);

        // ── Auto-save to history ──
        if (typeof window.saveAnalysisResult === 'function') {
            const summary = buildAnalysisSummary(data);
            window.saveAnalysisResult('Repo Analysis', repoUrl, summary);
        }

    } catch (err) {
        showToast("❌ Analysis failed. Check your URL.");
    }

    setLoading(btn, false);
}

/* ══════════════════════════════════════════════
   ZIP UPLOAD
══════════════════════════════════════════════ */
async function handleUploadSubmit(e) {
    e.preventDefault();

    const btn = document.getElementById("uploadBtn");
    setLoading(btn, true);
    hideAllResults();

    try {
        const file = document.getElementById("zipFile").files[0];
        const fd   = new FormData();
        fd.append("file", file);

        const res = await fetch("/api/analyze/upload", {
            method: "POST",
            body: fd
        });

        const data = await res.json();

        if (!res.ok) {
            showToast("❌ " + (data.error || "Upload failed"));
            return;
        }

        render(data);

        // ── Auto-save to history ──
        if (typeof window.saveAnalysisResult === 'function') {
            const summary = buildAnalysisSummary(data);
            window.saveAnalysisResult('ZIP Upload', file.name, summary);
        }

    } catch (err) {
        showToast("❌ Upload failed.");
    }

    setLoading(btn, false);
}

/* ══════════════════════════════════════════════
   DEBUG ERROR
══════════════════════════════════════════════ */
async function handleDebugSubmit() {
    const btn   = document.querySelector(".debug-submit-btn");
    const error = document.getElementById("errorText").value.trim();

    if (!error) { showToast("Please paste an error first"); return; }

    setLoading(btn, true);
    hideAllResults();

    try {
        const res = await fetch("/api/debug", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ error })
        });

        const txt = await res.text();

        document.getElementById("debugOutput").textContent = txt;
        document.getElementById("debugResultSection").classList.remove("hidden");
        document.getElementById("debugResultSection")
                .scrollIntoView({ behavior: "smooth", block: "start" });

        // ── Auto-save to history ──
        if (typeof window.saveAnalysisResult === 'function') {
            const short = error.substring(0, 80) + (error.length > 80 ? '…' : '');
            window.saveAnalysisResult('Debug', short, txt.substring(0, 300));
        }

    } catch (err) {
        showToast("❌ Debug request failed.");
    }

    setLoading(btn, false);
}

async function debugError() { await handleDebugSubmit(); }

/* ══════════════════════════════════════════════
   ARCHITECTURE DIAGRAM
══════════════════════════════════════════════ */
async function handleDiagramSubmit(e) {
    e.preventDefault();

    const btn              = document.getElementById("diagramBtn");
    const diagramResult    = document.getElementById("diagramResult");
    const diagramError     = document.getElementById("diagramError");
    const diagramMeta      = document.getElementById("diagramMeta");
    const diagramContainer = document.getElementById("diagramContainer");
    const diagramSource    = document.getElementById("diagramSource");

    setLoading(btn, true);
    hideAllResults();
    diagramError.classList.add("hidden");

    try {
        const repoUrl = document.getElementById("diagramRepoUrl").value.trim();

        const res = await fetch("/api/diagram/repo", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ repoUrl })
        });

        const data = await res.json();

        if (!res.ok) {
            diagramError.textContent = data.error || "Diagram generation failed";
            diagramError.classList.remove("hidden");
            diagramResult.classList.remove("hidden");
            return;
        }

        diagramMeta.textContent =
            (data.projectType || "Unknown") +
            (data.services && data.services.length > 0
                ? " · " + data.services.join(", ")
                : "");

        diagramSource.textContent = data.mermaid;

        await renderMermaid(diagramContainer, data.mermaid);

        diagramResult.classList.remove("hidden");
        diagramResult.scrollIntoView({ behavior: "smooth", block: "start" });

        // ── Auto-save to history ──
        if (typeof window.saveAnalysisResult === 'function') {
            window.saveAnalysisResult('Architecture Diagram', repoUrl,
                `Project: ${data.projectType || 'Unknown'}\nServices: ${(data.services || []).join(', ') || 'none'}`);
        }

    } catch (err) {
        showToast("❌ Diagram generation failed: " + err.message);
    }

    setLoading(btn, false);
}

/* ══════════════════════════════════════════════
   API DOCS
══════════════════════════════════════════════ */
async function handleApiDocsSubmit(e) {
    e.preventDefault();

    const btn = document.getElementById("apiDocsBtn");
    setLoading(btn, true);
    hideAllResults();

    try {
        const repoUrl = document.getElementById("apiDocsRepoUrl").value.trim();

        const res = await fetch("/api/docs/repo", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ repoUrl })
        });

        const data = await res.json();

        if (!res.ok) {
            showToast("❌ " + (data.error || "API doc generation failed"));
            return;
        }

        renderApiDocs(data);

        // ── Auto-save to history ──
        if (typeof window.saveAnalysisResult === 'function') {
            window.saveAnalysisResult('API Docs', repoUrl,
                `Found ${data.totalEndpoints || 0} endpoints in ${data.projectType || 'Unknown'} project.`);
        }

    } catch (err) {
        showToast("❌ API doc generation failed: " + err.message);
    }

    setLoading(btn, false);
}

/* ══════════════════════════════════════════════
   BUILD ANALYSIS SUMMARY (for history)
══════════════════════════════════════════════ */
function buildAnalysisSummary(data) {
    const lines = [];
    if (data.stack)         lines.push(`Stack: ${data.stack}`);
    if (data.securityStatus) lines.push(`Security: ${data.securityStatus} (${data.securityScore}/100)`);
    if (data.recommendations && data.recommendations.length > 0) {
        lines.push(`Top tip: ${data.recommendations[0]}`);
    }
    return lines.join('\n');
}

/* ══════════════════════════════════════════════
   RENDER API DOCS RESULT
══════════════════════════════════════════════ */
function renderApiDocs(data) {
    latestApiDocs = data;

    document.getElementById("apiDocsStackBadge").textContent =
        data.projectType || "Unknown";
    document.getElementById("apiDocsMeta").textContent =
        "DevOpsPilot AI · " + (data.totalEndpoints || 0) + " endpoints found";
    document.getElementById("apiDocsEndpointCount").textContent =
        data.totalEndpoints || 0;
    document.getElementById("apiDocsProjectType").textContent =
        data.projectType || "—";
    document.getElementById("apiDocsBaseUrl").textContent =
        data.baseUrl || "—";

    const warningsBanner = document.getElementById("apiDocsWarnings");
    if (data.warnings && data.warnings.length > 0) {
        warningsBanner.textContent = "⚠️ " + data.warnings.join(" · ");
        warningsBanner.classList.remove("hidden");
    } else {
        warningsBanner.classList.add("hidden");
    }

    document.getElementById("apiDocsMarkdown").textContent = data.markdownDoc || "";

    const container = document.getElementById("apiDocsAccordions");
    container.innerHTML = "";

    if (!data.endpoints || data.endpoints.length === 0) {
        container.innerHTML = `
            <div class="apidocs-empty">
                <div class="apidocs-empty-icon">🔍</div>
                No API endpoints detected in this repository.<br/>
                <small>Ensure controller/route files are included and not in ignored directories.</small>
            </div>`;
    } else {
        const grouped = groupByController(data.endpoints);
        let accIndex = 0;
        for (const [controller, eps] of Object.entries(grouped)) {
            const accId = "acc-apidoc-" + accIndex++;
            container.appendChild(buildControllerAccordion(accId, controller, eps));
        }
        const first = container.querySelector(".accordion");
        if (first) first.classList.add("open");
    }

    document.getElementById("apiDocsResult").classList.remove("hidden");
    document.getElementById("apiDocsResult")
            .scrollIntoView({ behavior: "smooth", block: "start" });
}

function groupByController(endpoints) {
    const map = {};
    for (const ep of endpoints) {
        const key = ep.controllerName || "Unknown";
        if (!map[key]) map[key] = [];
        map[key].push(ep);
    }
    return map;
}

function buildControllerAccordion(accId, controller, endpoints) {
    const acc = document.createElement("div");
    acc.className = "accordion";
    acc.id = accId;

    const header = document.createElement("button");
    header.className = "accordion-header";
    header.onclick = () => toggleAccordion(accId);
    header.innerHTML = `
        <span class="acc-icon">📂</span>
        <span class="acc-title">${escHtml(controller)}</span>
        <span class="acc-badge">${endpoints.length} endpoint${endpoints.length !== 1 ? "s" : ""}</span>
        <span class="acc-arrow">›</span>`;

    const body = document.createElement("div");
    body.className = "accordion-body";
    for (const ep of endpoints) body.appendChild(buildEndpointCard(ep));

    acc.appendChild(header);
    acc.appendChild(body);
    return acc;
}

function buildEndpointCard(ep) {
    const card = document.createElement("div");
    card.className = "endpoint-card";
    const method = (ep.method || "GET").toUpperCase();

    let html = `
        <div class="endpoint-path-row">
            <span class="method-badge method-${escHtml(method)}">${escHtml(method)}</span>
            <span class="endpoint-path">${escHtml(ep.path || "/")}</span>`;
    if (ep.methodName) html += `<span class="endpoint-handler">${escHtml(ep.methodName)}()</span>`;
    html += `</div>`;

    if (ep.description) html += `<div class="endpoint-desc">${escHtml(ep.description)}</div>`;

    if (ep.pathParams && ep.pathParams.length > 0) {
        html += `<table class="param-table"><tr><th>Parameter</th><th>Location</th><th>Required</th></tr>`;
        for (const p of ep.pathParams) {
            html += `<tr><td><code>${escHtml(p)}</code></td><td><span class="param-label param-path">path</span></td><td><span class="param-label param-required">required</span></td></tr>`;
        }
        html += `</table>`;
    }

    if (ep.queryParams && ep.queryParams.length > 0) {
        html += `<table class="param-table"><tr><th>Query Param</th><th>Location</th><th>Required</th></tr>`;
        for (const q of ep.queryParams) {
            html += `<tr><td><code>${escHtml(q)}</code></td><td><span class="param-label param-query">query</span></td><td><span class="param-label param-optional">optional</span></td></tr>`;
        }
        html += `</table>`;
    }

    if (ep.requestBody) {
        html += `<div style="margin-top:8px;font-size:12.5px;">
            <span class="param-label param-body">Body</span>
            <code style="margin-left:8px;font-size:12px;">${escHtml(ep.requestBody)}</code>
        </div>`;
    }

    const statusCode = inferStatusCode(method);
    const responseText = ep.responseType ? `${statusCode} — ${escHtml(ep.responseType)}` : `${statusCode} OK`;
    html += `<div style="margin-top:10px;"><span class="response-chip">✅ ${escHtml(responseText)}</span></div>`;

    card.innerHTML = html;
    return card;
}

function inferStatusCode(method) {
    switch ((method || "").toUpperCase()) {
        case "POST":   return "201";
        case "DELETE": return "204";
        default:       return "200";
    }
}

function downloadApiDocs(format) {
    if (!latestApiDocs) { showToast("No API docs to download"); return; }
    let content, fileName, type;
    if (format === "json") {
        content = latestApiDocs.jsonDoc || "{}";
        fileName = "api-documentation.json";
        type = "application/json";
    } else {
        content = latestApiDocs.markdownDoc || "";
        fileName = "api-documentation.md";
        type = "text/markdown";
    }
    const blob = new Blob([content], { type });
    const a    = document.createElement("a");
    a.href     = URL.createObjectURL(blob);
    a.download = fileName;
    a.click();
}

/* ══════════════════════════════════════════════
   MERMAID RENDERER
══════════════════════════════════════════════ */
async function renderMermaid(container, mermaidCode) {
    if (typeof mermaid === "undefined") {
        await loadScript("https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js");
    }
    mermaid.initialize({
        startOnLoad: false,
        theme: document.body.classList.contains("light") ? "default" : "dark",
        flowchart: { curve: "basis", padding: 20 },
        themeVariables: {
            primaryColor:        "#6366f1",
            primaryTextColor:    "#ffffff",
            primaryBorderColor:  "#8b5cf6",
            lineColor:           "#8b5cf6",
            secondaryColor:      "#111827",
            tertiaryColor:       "#111827",
            background:          "#0B1120",
            mainBkg:             "#111827",
            nodeBorder:          "#6366f1",
            clusterBkg:          "#1a2236",
            titleColor:          "#f1f5f9",
            edgeLabelBackground: "#111827",
            fontFamily:          "Inter, sans-serif"
        }
    });
    try {
        const id      = "mermaid-" + Date.now();
        const { svg } = await mermaid.render(id, mermaidCode);
        container.innerHTML = svg;
        const svgEl = container.querySelector("svg");
        if (svgEl) { svgEl.style.maxWidth = "100%"; svgEl.style.height = "auto"; }
    } catch (err) {
        container.innerHTML = `
            <div style="color:#f87171;text-align:center;padding:32px;font-size:14px;">
                ⚠️ Could not render diagram<br/>
                <small style="color:#94a3b8;">${err.message}</small>
            </div>`;
        console.error("Mermaid error:", err);
    }
}

function loadScript(src) {
    return new Promise((resolve, reject) => {
        const s   = document.createElement("script");
        s.src     = src;
        s.onload  = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
    });
}

/* ══════════════════════════════════════════════
   RENDER ANALYSIS RESULTS
══════════════════════════════════════════════ */
function render(data) {
    latestData = data;

    const stackText = data.stack || "Detected Stack";
    document.getElementById("stackBadge").textContent  = stackText;
    document.getElementById("stackSummary").textContent = stackText;

    document.getElementById("security").textContent =
        (data.securityStatus || "") + " (" + (data.securityScore || 0) + "/100)";

    setText("readme",          data.readme);
    setText("dockerfile",      data.dockerfile);
    setText("compose",         data.compose);
    setText("env",             data.env);
    setText("githubActions",   data.githubActions);
    setText("deploySteps",     data.deploySteps);
    setText("repoExplanation", data.repoExplanation);

    const section = document.getElementById("results");
    section.classList.remove("hidden");

    const first = document.querySelector("#accordions .accordion");
    if (first && !first.classList.contains("open")) first.classList.add("open");

    section.scrollIntoView({ behavior: "smooth", block: "start" });
}

function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value || "";
}

/* ══════════════════════════════════════════════
   ACCORDION
══════════════════════════════════════════════ */
function toggleAccordion(id) {
    const acc = document.getElementById(id);
    if (acc) acc.classList.toggle("open");
}

/* ══════════════════════════════════════════════
   LOADING
══════════════════════════════════════════════ */
function setLoading(button, loading) {
    if (!button) return;
    const text    = button.querySelector(".btn-text");
    const spinner = button.querySelector(".spinner");
    button.disabled = loading;
    if (text)    text.classList.toggle("hidden", loading);
    if (spinner) spinner.classList.toggle("hidden", !loading);
}

/* ══════════════════════════════════════════════
   THEME
══════════════════════════════════════════════ */
function toggleTheme() {
    document.body.classList.toggle("light");
    const mode = document.body.classList.contains("light") ? "light" : "dark";
    localStorage.setItem("theme", mode);
    syncThemeIcons();
}

function loadTheme() {
    if (localStorage.getItem("theme") === "light") {
        document.body.classList.add("light");
    }
}

function syncThemeIcons() {
    const icon = document.body.classList.contains("light") ? "☀️" : "🌙";
    const a = document.getElementById("themeIcon");
    const b = document.getElementById("themeIconMobile");
    if (a) a.textContent = icon;
    if (b) b.textContent = icon;
}

/* ══════════════════════════════════════════════
   COPY
══════════════════════════════════════════════ */
function copyCode(id) {
    const el = document.getElementById(id);
    if (!el) return;
    navigator.clipboard.writeText(el.textContent)
        .then(() => showToast("✅ Copied to clipboard"));
}

/* ══════════════════════════════════════════════
   DOWNLOADS
══════════════════════════════════════════════ */
function downloadSingle(fileName, id) {
    const text = document.getElementById(id).textContent;
    const blob = new Blob([text], { type: "text/plain" });
    const a    = document.createElement("a");
    a.href     = URL.createObjectURL(blob);
    a.download = fileName;
    a.click();
}

function downloadDiagram() {
    const svg = document.querySelector("#diagramContainer svg");
    if (!svg) { showToast("No diagram to download"); return; }
    const blob = new Blob([svg.outerHTML], { type: "image/svg+xml" });
    const a    = document.createElement("a");
    a.href     = URL.createObjectURL(blob);
    a.download = "architecture-diagram.svg";
    a.click();
}

function downloadZip() {
    let content = "";
    content += "README.md\n\n"           + (latestData.readme         || "") + "\n\n";
    content += "Dockerfile\n\n"          + (latestData.dockerfile      || "") + "\n\n";
    content += "docker-compose.yml\n\n"  + (latestData.compose         || "") + "\n\n";
    content += ".env.example\n\n"        + (latestData.env             || "") + "\n\n";
    content += "deploy.yml\n\n"          + (latestData.githubActions   || "") + "\n\n";
    content += "repo-explanation.md\n\n" + (latestData.repoExplanation || "") + "\n\n";
    const blob = new Blob([content], { type: "text/plain" });
    const a    = document.createElement("a");
    a.href     = URL.createObjectURL(blob);
    a.download = "devops-assets.txt";
    a.click();
}

/* ══════════════════════════════════════════════
   FILE LABEL
══════════════════════════════════════════════ */
function updateFileLabel(input) {
    const label = document.querySelector(".file-label-text");
    if (label && input.files[0]) label.textContent = "📁 " + input.files[0].name;
}

/* ══════════════════════════════════════════════
   TOAST
══════════════════════════════════════════════ */
function showToast(msg) {
    const existing = document.querySelector(".toast");
    if (existing) existing.remove();
    const toast = document.createElement("div");
    toast.className   = "toast";
    toast.textContent = msg;
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity    = "0";
        toast.style.transition = "opacity 0.4s";
        setTimeout(() => toast.remove(), 400);
    }, 2800);
}

/* ══════════════════════════════════════════════
   UTILITY
══════════════════════════════════════════════ */
function escHtml(str) {
    if (!str) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}
