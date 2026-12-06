(function () {
  "use strict";

  const STORAGE_KEY = "orbit-job-tracker-v1";
  const stages = ["SAVED", "APPLIED", "OA", "INTERVIEW", "OFFER", "REJECTED"];
  const stageLabels = {
    SAVED: "Saved",
    APPLIED: "Applied",
    OA: "Assessment",
    INTERVIEW: "Interview",
    OFFER: "Offer",
    REJECTED: "Rejected"
  };
  const skillWords = [
    "javascript", "typescript", "react", "node.js", "python", "sql", "figma",
    "product strategy", "user research", "accessibility", "aws", "docker",
    "graphql", "leadership", "data analysis", "communication", "agile", "css"
  ];
  const day = 86400000;

  function dateOffset(offset) {
    return new Date(Date.now() + offset * day).toISOString();
  }

  function makeSeed() {
    return {
      applications: [
        { id: "seed-1", roleTitle: "Senior Product Designer", company: "Linear", location: "Remote", source: "Referral", stage: "INTERVIEW", createdAt: dateOffset(-2), updatedAt: dateOffset(-1), url: "", jdText: "Product design, user research, Figma, accessibility and design systems." },
        { id: "seed-2", roleTitle: "Product Designer", company: "Notion", location: "New York, NY", source: "LinkedIn", stage: "APPLIED", createdAt: dateOffset(-4), updatedAt: dateOffset(-3), url: "", jdText: "Product strategy, Figma, user research and cross-functional communication." },
        { id: "seed-3", roleTitle: "UX Designer", company: "Figma", location: "San Francisco, CA", source: "Careers page", stage: "OA", createdAt: dateOffset(-6), updatedAt: dateOffset(-2), url: "", jdText: "Accessibility, design systems, CSS, product design and collaboration." },
        { id: "seed-4", roleTitle: "Product Design Lead", company: "Stripe", location: "Remote", source: "Referral", stage: "SAVED", createdAt: dateOffset(-8), updatedAt: dateOffset(-8), url: "", jdText: "Leadership, product strategy, user research and data analysis." },
        { id: "seed-5", roleTitle: "Interaction Designer", company: "Webflow", location: "Remote", source: "LinkedIn", stage: "APPLIED", createdAt: dateOffset(-10), updatedAt: dateOffset(-7), url: "", jdText: "Figma, CSS, accessibility, React and design systems." }
      ],
      tasks: [
        { id: "task-1", title: "Prepare portfolio walkthrough", applicationId: "seed-1", dueAt: dateOffset(1), done: false },
        { id: "task-2", title: "Complete product design exercise", applicationId: "seed-3", dueAt: dateOffset(2), done: false },
        { id: "task-3", title: "Follow up with the recruiting team", applicationId: "seed-2", dueAt: dateOffset(3), done: false }
      ]
    };
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return makeSeed();
      const state = JSON.parse(saved);
      if (!state || !Array.isArray(state.applications) || !Array.isArray(state.tasks)) {
        throw new Error("Saved tracker data is not in the expected format.");
      }
      return state;
    } catch (error) {
      console.error("Could not read saved tracker data.", error);
      return makeSeed();
    }
  }

  let state = loadState();
  let activeView = "dashboard";
  let searchTerm = "";
  let stageFilter = "ALL";
  let toastTimer;

  const page = document.getElementById("page-content");
  const appModal = document.getElementById("application-modal");
  const taskModal = document.getElementById("task-modal");
  const toast = document.getElementById("toast");
  const viewTitles = {
    dashboard: "Overview",
    applications: "Applications",
    pipeline: "Pipeline",
    tasks: "Tasks",
    analytics: "Analytics"
  };

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error("Could not save tracker data.", error);
      showToast("Could not save changes in this browser.", true);
      return false;
    }
  }

  function showToast(message, isError) {
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.toggle("error", Boolean(isError));
    toast.classList.add("show");
    toastTimer = window.setTimeout(function () { toast.classList.remove("show"); }, 2600);
  }

  function filteredApplications() {
    const query = searchTerm.trim().toLowerCase();
    return state.applications.filter(function (application) {
      const matchesQuery = !query || [
        application.roleTitle, application.company, application.location, application.stage
      ].some(function (value) { return String(value || "").toLowerCase().includes(query); });
      return matchesQuery && (stageFilter === "ALL" || application.stage === stageFilter);
    });
  }

  function getApplication(id) {
    return state.applications.find(function (application) { return application.id === id; });
  }

  function initials(name) {
    return String(name || "?").trim().split(/\s+/).slice(0, 2).map(function (part) {
      return part[0] || "";
    }).join("").toUpperCase();
  }

  function tone(name) {
    const tones = ["green", "violet", "orange", "blue"];
    let hash = 0;
    for (let i = 0; i < String(name).length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) | 0;
    return tones[Math.abs(hash) % tones.length];
  }

  function formatDate(dateString, includeTime) {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return "No date";
    const options = includeTime ? { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" } : { month: "short", day: "numeric" };
    return new Intl.DateTimeFormat(undefined, options).format(date);
  }

  function relativeDate(dateString) {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return "Unknown date";
    const diff = Math.floor((Date.now() - date.getTime()) / day);
    if (diff <= 0) return "Today";
    if (diff === 1) return "Yesterday";
    if (diff < 7) return diff + " days ago";
    return formatDate(dateString, false);
  }

  function statusPill(stage) {
    const safeStage = stages.includes(stage) ? stage : "SAVED";
    return '<span class="stage-pill stage-' + safeStage.toLowerCase() + '">' + escapeHtml(stageLabels[safeStage]) + "</span>";
  }

  function companyMark(company, small) {
    return '<span class="company-logo' + (small ? " small" : "") + '" data-tone="' + tone(company) + '">' + escapeHtml(initials(company)) + "</span>";
  }

  function pageHeading(title, subtitle, action) {
    return '<div class="page-heading"><div><span class="eyebrow">YOUR JOB SEARCH</span><h1>' + title + '</h1><p>' + subtitle + '</p></div>' + (action || "") + "</div>";
  }

  function addApplicationButton(label) {
    return '<button class="button button-primary" data-action="add-application"><span>＋</span>' + (label || "Add application") + "</button>";
  }

  function applicationRow(application) {
    return "<tr><td><div class=\"role-cell\">" + companyMark(application.company, true) + "<span>" + escapeHtml(application.roleTitle) + "</span></div></td><td>" + escapeHtml(application.company) + "</td><td>" + escapeHtml(application.location || "—") + "</td><td>" + statusPill(application.stage) + "</td><td>" + escapeHtml(relativeDate(application.createdAt)) + '</td><td><button class="row-menu" data-action="delete-application" data-id="' + escapeHtml(application.id) + '" aria-label="Delete ' + escapeHtml(application.roleTitle) + '">···</button></td></tr>';
  }

  function tableMarkup(applications) {
    if (!applications.length) {
      return '<div class="empty-state"><strong>No applications found</strong>Try another search or add your next opportunity.</div>';
    }
    return '<div class="table-wrap"><table class="applications-table"><thead><tr><th>ROLE</th><th>COMPANY</th><th>LOCATION</th><th>STAGE</th><th>ADDED</th><th></th></tr></thead><tbody>' + applications.map(applicationRow).join("") + "</tbody></table></div>";
  }

  function funnelMarkup(applications) {
    const funnelStages = ["APPLIED", "OA", "INTERVIEW", "OFFER", "REJECTED"];
    const counts = funnelStages.map(function (stage) {
      return applications.filter(function (application) { return application.stage === stage; }).length;
    });
    const max = Math.max.apply(null, counts.concat([1]));
    return funnelStages.map(function (stage, index) {
      const width = counts[index] ? Math.max(9, Math.round(counts[index] / max * 100)) : 0;
      return '<div class="funnel-row"><span>' + escapeHtml(stageLabels[stage]) + '</span><div class="funnel-track"><div class="funnel-fill" style="width:' + width + '%"></div></div><span class="funnel-count">' + counts[index] + "</span></div>";
    }).join("");
  }

  function recentActivity(applications) {
    const recent = applications.slice().sort(function (a, b) {
      return new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt);
    }).slice(0, 4);
    if (!recent.length) return '<div class="empty-state">Your recent applications will show up here.</div>';
    return recent.map(function (application) {
      return '<div class="activity-item">' + companyMark(application.company, false) + '<div class="activity-copy"><strong>' + escapeHtml(application.roleTitle) + '</strong><span>' + escapeHtml(application.company) + " · " + escapeHtml(relativeDate(application.updatedAt || application.createdAt)) + "</span></div>" + statusPill(application.stage) + "</div>";
    }).join("");
  }

  function dashboard() {
    const applications = filteredApplications();
    const total = state.applications.length;
    const active = state.applications.filter(function (item) { return !["REJECTED", "OFFER"].includes(item.stage); }).length;
    const interviews = state.applications.filter(function (item) { return item.stage === "INTERVIEW"; }).length;
    const offers = state.applications.filter(function (item) { return item.stage === "OFFER"; }).length;
    const tasksOpen = state.tasks.filter(function (task) { return !task.done; }).length;
    const tasksDue = state.tasks.filter(function (task) {
      return !task.done && new Date(task.dueAt).getTime() < Date.now() + 7 * day;
    }).length;
    const weekStart = Date.now() - 7 * day;
    const thisWeek = state.applications.filter(function (item) { return new Date(item.createdAt).getTime() >= weekStart; }).length;
    return pageHeading("Good to see you, Alex <span aria-hidden=\"true\">✳</span>", "Here’s what’s happening with your job search today.", addApplicationButton()) +
      '<div class="stats-grid">' +
      '<article class="stat-card"><div class="stat-top"><span>Total applications</span><span class="stat-icon">▤</span></div><div class="stat-value">' + total + '<span class="stat-note">all time</span></div><div class="stat-foot"><span class="positive">+' + thisWeek + " this week</span></div></article>" +
      '<article class="stat-card"><div class="stat-top"><span>In progress</span><span class="stat-icon blue">◷</span></div><div class="stat-value">' + active + '<span class="stat-note">active roles</span></div><div class="stat-foot">Keep your pipeline moving</div></article>' +
      '<article class="stat-card"><div class="stat-top"><span>Interviews</span><span class="stat-icon amber">✳</span></div><div class="stat-value">' + interviews + '<span class="stat-note">' + offers + " offers</span></div><div class=\"stat-foot\">You’re making progress</div></article>" +
      '<article class="stat-card"><div class="stat-top"><span>Open tasks</span><span class="stat-icon rose">✓</span></div><div class="stat-value">' + tasksOpen + '<span class="stat-note">' + tasksDue + " due soon</span></div><div class=\"stat-foot\">Stay on top of follow-ups</div></article></div>" +
      '<div class="dashboard-grid"><section class="panel"><div class="panel-heading"><div><h2>Application funnel</h2><p>A snapshot of your progress</p></div><button class="text-button" data-view="analytics">View analytics ↗</button></div><div class="funnel">' + funnelMarkup(state.applications) + '</div></section>' +
      '<section class="panel"><div class="panel-heading"><div><h2>Recently updated</h2><p>Your latest activity</p></div><button class="text-button" data-view="applications">View all →</button></div><div class="activity-list">' + recentActivity(state.applications) + "</div></section></div>" +
      '<section class="panel table-panel"><div class="panel-heading"><div><h2>Recent applications</h2><p>Your opportunities, all in one place</p></div><button class="text-button" data-view="applications">All applications →</button></div>' + tableMarkup(applications.slice().sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); }).slice(0, 5)) + "</section>";
  }

  function applicationsView() {
    const options = ['<option value="ALL">All stages</option>'].concat(stages.map(function (stage) {
      return '<option value="' + stage + '"' + (stageFilter === stage ? " selected" : "") + ">" + escapeHtml(stageLabels[stage]) + "</option>";
    })).join("");
    return pageHeading("Applications", "Keep every opportunity organized and moving forward.", addApplicationButton()) +
      '<section class="panel"><div class="panel-heading"><div><h2>Your applications</h2><p>' + state.applications.length + ' opportunities tracked</p></div><div class="filter-row"><select id="stage-filter" aria-label="Filter by stage">' + options + '</select><button class="button button-quiet" data-action="export-csv">↓ Export</button><button class="button button-quiet" data-action="import-csv">↑ Import</button></div></div>' + tableMarkup(filteredApplications()) + "</section>";
  }

  function pipelineView() {
    const columns = ["SAVED", "APPLIED", "OA", "INTERVIEW", "OFFER"];
    const all = filteredApplications();
    const board = columns.map(function (stage) {
      const items = all.filter(function (application) { return application.stage === stage; });
      return '<section class="pipeline-column"><div class="column-heading">' + escapeHtml(stageLabels[stage]) + "<span>" + items.length + "</span></div>" + items.map(function (application) {
        const options = stages.map(function (value) {
          return '<option value="' + value + '"' + (value === application.stage ? " selected" : "") + ">" + escapeHtml(stageLabels[value]) + "</option>";
        }).join("");
        return '<article class="pipeline-card"><h3>' + escapeHtml(application.roleTitle) + '</h3><p>' + escapeHtml(application.company) + " · " + escapeHtml(application.location || "Remote") + '</p><div class="card-meta"><span>' + escapeHtml(relativeDate(application.createdAt)) + '</span><select data-action="change-stage" data-id="' + escapeHtml(application.id) + '" aria-label="Change stage for ' + escapeHtml(application.roleTitle) + '">' + options + "</select></div></article>";
      }).join("") + "</section>";
    }).join("");
    const rejected = all.filter(function (item) { return item.stage === "REJECTED"; }).length;
    return pageHeading("Your pipeline", "A clear view of every opportunity and its next step.", addApplicationButton()) +
      (rejected ? '<p class="pipeline-note">' + rejected + " closed application" + (rejected === 1 ? "" : "s") + " · " + '<button class="text-button" data-view="applications">View all applications</button></p>' : "") +
      '<div class="pipeline-scroll"><div class="pipeline-board">' + board + "</div></div>";
  }

  function tasksView() {
    const tasks = state.tasks.slice().sort(function (a, b) {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return new Date(a.dueAt) - new Date(b.dueAt);
    });
    const list = tasks.length ? tasks.map(function (task) {
      const application = getApplication(task.applicationId);
      return '<div class="task-item' + (task.done ? " done" : "") + '"><input class="task-check" type="checkbox" data-action="toggle-task" data-id="' + escapeHtml(task.id) + '"' + (task.done ? " checked" : "") + ' aria-label="Mark ' + escapeHtml(task.title) + ' complete"><div class="task-copy"><strong>' + escapeHtml(task.title) + '</strong><span>' + escapeHtml(application ? application.roleTitle + " · " + application.company : "General job search") + "</span></div><span class=\"task-date\">" + escapeHtml(formatDate(task.dueAt, true)) + "</span></div>";
    }).join("") : '<div class="empty-state"><strong>No tasks yet</strong>Add a reminder to keep your next step in view.</div>';
    return pageHeading("Tasks & reminders", "Your follow-ups, preparation, and next steps.", '<button class="button button-primary" data-action="add-task"><span>＋</span>Add a task</button>') +
      '<section class="panel"><div class="panel-heading"><div><h2>All tasks</h2><p>' + tasks.filter(function (task) { return !task.done; }).length + " open · " + tasks.filter(function (task) { return task.done; }).length + " completed</p></div></div><div class=\"task-list\">" + list + "</div></section>" +
      '<p class="helper-copy">Tasks are saved in this browser. Add due dates to keep your follow-ups easy to find.</p>';
  }

  function analyticsView() {
    const now = new Date();
    const weeks = [];
    for (let index = 5; index >= 0; index -= 1) {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() - index * 7);
      const end = new Date(start.getTime() + 7 * day);
      const count = state.applications.filter(function (application) {
        const created = new Date(application.createdAt);
        return created >= start && created < end;
      }).length;
      weeks.push({ label: new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(start), count: count });
    }
    const max = Math.max.apply(null, weeks.map(function (week) { return week.count; }).concat([1]));
    const bars = weeks.map(function (week) {
      const height = week.count ? Math.max(6, Math.round(week.count / max * 100)) : 2;
      return '<div class="bar-column"><span class="bar-value">' + week.count + '</span><div class="bar" style="height:' + height + '%"></div><span>' + escapeHtml(week.label) + "</span></div>";
    }).join("");
    const total = state.applications.length;
    const responded = state.applications.filter(function (item) { return ["OA", "INTERVIEW", "OFFER", "REJECTED"].includes(item.stage); }).length;
    const responseRate = total ? Math.round(responded / total * 100) : 0;
    const offerRate = total ? Math.round(state.applications.filter(function (item) { return item.stage === "OFFER"; }).length / total * 100) : 0;
    const keywords = Array.from(new Set(state.applications.flatMap(function (application) { return extractKeywords(application.jdText || ""); }))).slice(0, 12);
    const keywordTags = keywords.length ? keywords.map(function (word) { return '<span class="keyword">' + escapeHtml(word) + "</span>"; }).join("") : '<span class="stat-note">Add job descriptions to discover recurring skills.</span>';
    return pageHeading("Analytics", "Understand your momentum and where your search is headed.", "") +
      '<div class="analytics-grid"><section class="panel"><div class="panel-heading"><div><h2>Applications over time</h2><p>New applications by week · last 6 weeks</p></div></div><div class="bar-chart">' + bars + '</div><div class="chart-legend"><span>Applications added each week</span><span>' + total + " total</span></div></section>" +
      '<section class="panel"><div class="panel-heading"><div><h2>Search health</h2><p>A few helpful signals</p></div></div><div class="metric-list"><div class="metric-row"><span>Response rate</span><strong>' + responseRate + '%</strong></div><div class="metric-row"><span>Offer rate</span><strong>' + offerRate + '%</strong></div><div class="metric-row"><span>Active applications</span><strong>' + state.applications.filter(function (item) { return !["OFFER", "REJECTED"].includes(item.stage); }).length + "</strong></div></div></section></div>" +
      '<section class="panel table-panel"><div class="panel-heading"><div><h2>Recurring job keywords</h2><p>Extracted from the descriptions you’ve saved</p></div></div><div style="padding:0 17px 17px"><div class="keywords">' + keywordTags + "</div></div></section>";
  }

  function extractKeywords(text) {
    const normalized = String(text || "").toLowerCase();
    return skillWords.filter(function (word) { return normalized.includes(word); });
  }

  function updateChrome() {
    document.getElementById("breadcrumb-current").textContent = viewTitles[activeView];
    document.querySelectorAll(".nav-link").forEach(function (button) {
      button.classList.toggle("active", button.dataset.view === activeView);
    });
    document.getElementById("application-count").textContent = String(state.applications.length);
    document.getElementById("task-count").textContent = String(state.tasks.filter(function (task) { return !task.done; }).length);
    const thisWeek = state.applications.filter(function (application) {
      return new Date(application.createdAt).getTime() >= Date.now() - 7 * day;
    }).length;
    document.getElementById("goal-progress").style.width = Math.min(100, thisWeek / 5 * 100) + "%";
    document.getElementById("goal-caption").textContent = Math.min(thisWeek, 5) + " / 5 applications";
    document.getElementById("global-search").value = searchTerm;
  }

  function render() {
    updateChrome();
    const views = {
      dashboard: dashboard,
      applications: applicationsView,
      pipeline: pipelineView,
      tasks: tasksView,
      analytics: analyticsView
    };
    page.innerHTML = views[activeView]();
  }

  function openTaskModal() {
    const select = document.getElementById("task-application");
    select.innerHTML = '<option value="">General job search</option>' + state.applications.map(function (application) {
      return '<option value="' + escapeHtml(application.id) + '">' + escapeHtml(application.roleTitle + " · " + application.company) + "</option>";
    }).join("");
    const date = new Date(Date.now() + day);
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    document.querySelector('#task-form [name="dueAt"]').value = date.toISOString().slice(0, 16);
    taskModal.showModal();
  }

  function deleteApplication(id) {
    const application = getApplication(id);
    if (!application) return;
    if (!window.confirm('Delete "' + application.roleTitle + ' at ' + application.company + '"? Its linked tasks will also be removed.')) return;
    state.applications = state.applications.filter(function (item) { return item.id !== id; });
    state.tasks = state.tasks.filter(function (task) { return task.applicationId !== id; });
    const saved = persist();
    render();
    if (saved) showToast("Application deleted.");
  }

  function exportCsv() {
    const headers = ["company", "roleTitle", "url", "stage", "location", "source", "createdAt"];
    const quote = function (value) { return '"' + String(value == null ? "" : value).replace(/"/g, '""') + '"'; };
    const rows = [headers.join(",")].concat(state.applications.map(function (application) {
      return headers.map(function (header) { return quote(application[header]); }).join(",");
    }));
    const blob = new Blob(["\uFEFF" + rows.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "orbit-applications.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(link.href); }, 0);
    showToast("Applications exported.");
  }

  function parseCsv(text) {
    const rows = [];
    let row = [];
    let cell = "";
    let quoted = false;
    for (let index = 0; index < text.length; index += 1) {
      const char = text[index];
      if (quoted && char === '"' && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        quoted = !quoted;
      } else if (!quoted && char === ",") {
        row.push(cell);
        cell = "";
      } else if (!quoted && (char === "\n" || char === "\r")) {
        if (char === "\r" && text[index + 1] === "\n") index += 1;
        row.push(cell);
        if (row.some(function (value) { return value.trim(); })) rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += char;
      }
    }
    row.push(cell);
    if (row.some(function (value) { return value.trim(); })) rows.push(row);
    return rows;
  }

  document.addEventListener("click", function (event) {
    const viewButton = event.target.closest("[data-view]");
    if (viewButton) {
      activeView = viewButton.dataset.view;
      document.getElementById("sidebar").classList.remove("open");
      render();
      return;
    }
    const closeButton = event.target.closest("[data-close]");
    if (closeButton) {
      document.getElementById(closeButton.dataset.close).close();
      return;
    }
    const actionButton = event.target.closest("[data-action]");
    if (!actionButton) return;
    switch (actionButton.dataset.action) {
      case "add-application":
        document.getElementById("application-form").reset();
        appModal.showModal();
        break;
      case "add-task":
        openTaskModal();
        break;
      case "delete-application":
        deleteApplication(actionButton.dataset.id);
        break;
      case "export-csv":
        exportCsv();
        break;
      case "import-csv":
        document.getElementById("csv-input").click();
        break;
      default:
        break;
    }
  });

  document.addEventListener("change", function (event) {
    const target = event.target;
    if (target.id === "stage-filter") {
      stageFilter = target.value;
      render();
    } else if (target.dataset.action === "change-stage") {
      const application = getApplication(target.dataset.id);
      if (application && stages.includes(target.value)) {
        application.stage = target.value;
        application.updatedAt = new Date().toISOString();
        const saved = persist();
        render();
        if (saved) showToast("Application moved to " + stageLabels[target.value] + ".");
      }
    } else if (target.dataset.action === "toggle-task") {
      const task = state.tasks.find(function (item) { return item.id === target.dataset.id; });
      if (task) {
        task.done = target.checked;
        const saved = persist();
        render();
        if (saved) showToast(task.done ? "Task completed." : "Task reopened.");
      }
    }
  });

  document.getElementById("application-form").addEventListener("submit", function (event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const roleTitle = String(form.get("roleTitle") || "").trim();
    const company = String(form.get("company") || "").trim();
    if (!roleTitle || !company) {
      showToast("Add both a role title and company.", true);
      return;
    }
    const application = {
      id: window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2),
      roleTitle: roleTitle,
      company: company,
      location: String(form.get("location") || "").trim(),
      source: String(form.get("source") || "").trim(),
      url: String(form.get("url") || "").trim(),
      jdText: String(form.get("jdText") || "").trim(),
      stage: stages.includes(form.get("stage")) ? form.get("stage") : "SAVED",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    state.applications.unshift(application);
    const saved = persist();
    appModal.close();
    activeView = "applications";
    render();
    if (saved) showToast("Application added.");
  });

  document.getElementById("task-form").addEventListener("submit", function (event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") || "").trim();
    const dueAt = new Date(String(form.get("dueAt") || ""));
    if (!title || Number.isNaN(dueAt.getTime())) {
      showToast("Add a task and a valid due date.", true);
      return;
    }
    state.tasks.push({
      id: window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2),
      title: title,
      applicationId: String(form.get("applicationId") || ""),
      dueAt: dueAt.toISOString(),
      done: false
    });
    const saved = persist();
    taskModal.close();
    event.currentTarget.reset();
    render();
    if (saved) showToast("Task added.");
  });

  document.getElementById("global-search").addEventListener("input", function (event) {
    searchTerm = event.target.value;
    if (!["applications", "dashboard", "pipeline"].includes(activeView)) activeView = "applications";
    render();
    const input = document.getElementById("global-search");
    input.focus();
    input.setSelectionRange(searchTerm.length, searchTerm.length);
  });

  document.getElementById("csv-input").addEventListener("change", function (event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const rows = parseCsv(String(reader.result || ""));
        if (rows.length < 2) throw new Error("The CSV must include a header and at least one application.");
        const headers = rows[0].map(function (header) { return header.replace(/^\uFEFF/, "").trim().toLowerCase(); });
        if (!headers.includes("company") || !headers.includes("roletitle")) {
          throw new Error("CSV needs at least company and roleTitle columns.");
        }
        let imported = 0;
        rows.slice(1).forEach(function (row) {
          const record = {};
          headers.forEach(function (header, index) { record[header] = row[index] || ""; });
          if (!record.company.trim() || !record.roletitle.trim()) return;
          const recordStage = (record.stage || "").toUpperCase();
          const stage = stages.includes(recordStage) ? recordStage : "SAVED";
          state.applications.push({
            id: window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2),
            roleTitle: record.roletitle.trim(),
            company: record.company.trim(),
            url: String(record.url || "").trim(),
            stage: stage,
            location: (record.location || "").trim(),
            source: (record.source || "").trim(),
            jdText: "",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
          imported += 1;
        });
        if (!imported) throw new Error("No valid application rows were found.");
        const saved = persist();
        render();
        if (saved) showToast(imported + " application" + (imported === 1 ? "" : "s") + " imported.");
      } catch (error) {
        console.error("Could not import CSV.", error);
        showToast(error.message || "Could not import this CSV file.", true);
      } finally {
        event.target.value = "";
      }
    };
    reader.onerror = function () {
      showToast("Could not read the selected CSV file.", true);
      event.target.value = "";
    };
    reader.readAsText(file);
  });

  document.getElementById("menu-toggle").addEventListener("click", function () {
    document.getElementById("sidebar").classList.toggle("open");
  });

  document.addEventListener("keydown", function (event) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      document.getElementById("global-search").focus();
    }
    if (event.key === "Escape") document.getElementById("sidebar").classList.remove("open");
  });

  render();
}());
