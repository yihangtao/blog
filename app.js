(() => {
  const AWESOME_REPO = "https://github.com/yihangtao/Awesome-Spatial-Video-Generation";
  const state = {
    manifest: null,
    archive: [],
    currentDate: null,
    dayData: null,
    tab: "overview",
    paperFilter: "all",
    newsFilter: "all",
    query: "",
  };

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

  const highlight = (text, q) => {
    const safe = esc(text);
    if (!q) return safe;
    const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return safe.replace(new RegExp(`(${escapedQ})`, "gi"), "<mark>$1</mark>");
  };

  // Theme init
  const savedTheme = localStorage.getItem("spatial-daily-theme") ||
    (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const applyTheme = (t) => {
    document.documentElement.setAttribute("data-theme", t);
    document.getElementById("theme-icon").textContent = t === "dark" ? "☀️" : "🌙";
    localStorage.setItem("spatial-daily-theme", t);
  };
  applyTheme(savedTheme);
  document.getElementById("theme-toggle").onclick = () => {
    applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
  };

  const routeBadge = (route) => {
    const r = String(route || "").toLowerCase();
    if (r.includes("video")) return { cls: "blue", label: "🎥 Spatial Video" };
    if (r.includes("recon") || r.includes("refin")) return { cls: "green", label: "🏗️ Generative Recon" };
    if (r.includes("agent") || r.includes("code")) return { cls: "purple", label: "🤖 Agentic World" };
    if (r.includes("bench") || r.includes("dataset") || r.includes("industry")) return { cls: "amber", label: "📊 Frontier & Bench" };
    return { cls: "blue", label: route || "Research" };
  };

  const newsCatBadge = (cat) => {
    const c = String(cat || "").toLowerCase();
    if (c.includes("spatial") || c.includes("空间")) return { cls: "blue", label: "🌐 空间视频 / 世界模型", key: "spatial" };
    if (c.includes("agent")) return { cls: "purple", label: "🤖 Agentic AI", key: "agent" };
    if (c.includes("tech") || c.includes("科技")) return { cls: "amber", label: "💻 科技与安全", key: "tech" };
    return { cls: "green", label: "🌍 国际头条", key: "world" };
  };

  const renderPaperCard = (p, q = "", showDate = false) => {
    const rb = routeBadge(p.route);
    const links = [];
    if (p.arxiv_id) {
      links.push(`<a class="link-chip" href="https://arxiv.org/abs/${esc(p.arxiv_id)}" target="_blank" rel="noopener">arXiv:${esc(p.arxiv_id)} ↗</a>`);
    }
    if (p.website) {
      links.push(`<a class="link-chip" href="${esc(p.website)}" target="_blank" rel="noopener">Website ↗</a>`);
    }
    if (p.code) {
      links.push(`<a class="link-chip" href="${esc(p.code)}" target="_blank" rel="noopener">GitHub ↗</a>`);
    }
    links.push(`<a class="link-chip" href="${AWESOME_REPO}" target="_blank" rel="noopener">Awesome Repo ↗</a>`);

    return `
      <article class="item-card">
        <div class="item-top">
          <span class="badge ${rb.cls}">${rb.label}</span>
          ${p.venue ? `<span class="badge rose">${esc(p.venue)}</span>` : ""}
          ${p.subroute ? `<span class="badge mono">${esc(p.subroute)}</span>` : ""}
          ${showDate && p.date ? `<span class="item-date-tag">${esc(p.date)}</span>` : ""}
        </div>
        <div class="item-method">${highlight(p.method || p.title, q)}</div>
        ${p.title && p.title !== p.method ? `<div class="item-title">${highlight(p.title, q)}</div>` : ""}
        ${p.takeaway ? `<div class="item-summary">${highlight(p.takeaway, q)}</div>` : ""}
        <div class="links-row">${links.join("")}</div>
      </article>`;
  };

  const renderNewsCard = (n, q = "", showDate = false) => {
    const cb = newsCatBadge(n.category);
    const links = (n.links && n.links.length ? n.links : (n.url ? [{ label: n.source || "原文", url: n.url }] : []));
    return `
      <article class="item-card">
        <div class="item-top">
          <span class="badge ${cb.cls}">${cb.label}</span>
          ${n.source ? `<span class="badge mono">${esc(n.source)}</span>` : ""}
          ${showDate && n.date ? `<span class="item-date-tag">${esc(n.date)}</span>` : ""}
        </div>
        <div class="item-method">${highlight(n.title, q)}</div>
        ${n.summary ? `<div class="item-summary">${highlight(n.summary, q)}</div>` : ""}
        ${links.length ? `<div class="links-row">${links.map(l => `<a class="link-chip" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join("")}</div>` : ""}
      </article>`;
  };

  function renderStats() {
    const m = state.manifest;
    if (!m) return;
    document.getElementById("stats-strip").innerHTML = `
      <span class="stat-chip">📅 归档天数 <strong>${m.days.length}</strong></span>
      <span class="stat-chip">📄 累计精选论文 <strong>${m.total_papers}</strong></span>
      <span class="stat-chip">📰 累计精选资讯 <strong>${m.total_news}</strong></span>
      <span class="stat-chip">🕒 最新更新 <strong>${esc(m.updated_at)}</strong></span>
    `;
  }

  function renderDateSelect() {
    const sel = document.getElementById("date-select");
    sel.innerHTML = state.manifest.days
      .map((d) => `<option value="${esc(d.date)}" ${d.date === state.currentDate ? "selected" : ""}>${esc(d.date)} (${d.papers_count}P / ${d.news_count}N)</option>`)
      .join("");
  }

  function renderOverview() {
    const d = state.dayData;
    const el = document.getElementById("tab-overview");
    if (!d) {
      el.innerHTML = `<div class="empty-state">暂无当日数据</div>`;
      return;
    }

    const highlights = d.highlights || [];
    const hlHtml = highlights.length ? `
      <div class="sec-head">
        <h2 class="sec-title">🌟 ${esc(d.date)} 重点深度精选</h2>
        <a class="sec-link" href="${AWESOME_REPO}" target="_blank" rel="noopener">查看 Awesome-Spatial-Video-Generation ↗</a>
      </div>
      <div class="highlights-grid">
        ${highlights.map((h) => {
          const kind = h.kind || "video";
          const links = (h.links || []).map((l) => `<a class="link-chip" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join("");
          return `
            <article class="hl-card ${esc(kind)}">
              <div class="hl-meta">
                <span class="badge ${kind === "recon" ? "green" : kind === "agent" ? "purple" : kind === "news" ? "amber" : "blue"}">${esc(h.tag || "精选")}</span>
                ${h.arxiv_id ? `<span class="badge mono">arXiv:${esc(h.arxiv_id)}</span>` : ""}
              </div>
              <div class="hl-title">${esc(h.title)}</div>
              <div class="hl-body">${esc(h.summary)}</div>
              ${links ? `<div class="links-row">${links}</div>` : ""}
            </article>`;
        }).join("")}
      </div>` : "";

    const topPapers = (d.papers || []).slice(0, 6);
    const topNews = (d.news || []).slice(0, 6);

    el.innerHTML = `
      ${hlHtml}
      <div class="split-grid">
        <div>
          <div class="sec-head">
            <h2 class="sec-title">📄 当日精选论文 (${(d.papers || []).length})</h2>
            <button class="sec-link" data-jump="papers">查看全部 →</button>
          </div>
          <div class="cards-list">
            ${topPapers.length ? topPapers.map((p) => renderPaperCard(p)).join("") : '<div class="empty-state">今日暂无新增论文</div>'}
          </div>
        </div>
        <div>
          <div class="sec-head">
            <h2 class="sec-title">📰 当日头条与 AI 动态 (${(d.news || []).length})</h2>
            <button class="sec-link" data-jump="news">查看全部 →</button>
          </div>
          <div class="cards-list">
            ${topNews.length ? topNews.map((n) => renderNewsCard(n)).join("") : '<div class="empty-state">今日暂无新闻</div>'}
          </div>
        </div>
      </div>
    `;

    el.querySelectorAll("[data-jump]").forEach((btn) => {
      btn.onclick = () => switchTab(btn.dataset.jump);
    });
  }

  function renderPapers() {
    const d = state.dayData;
    const el = document.getElementById("tab-papers");
    const all = (d && d.papers) || [];
    const filters = [
      { key: "all", label: `全部 (${all.length})` },
      { key: "video", label: "🎥 Spatial Video" },
      { key: "recon", label: "🏗️ Generative Recon" },
      { key: "agent", label: "🤖 Agentic World" },
      { key: "bench", label: "📊 Benchmarks & Frontier" },
    ];
    const filtered = all.filter((p) => {
      if (state.paperFilter === "all") return true;
      const r = String(p.route || "").toLowerCase();
      if (state.paperFilter === "video") return r.includes("video");
      if (state.paperFilter === "recon") return r.includes("recon") || r.includes("refin");
      if (state.paperFilter === "agent") return r.includes("agent") || r.includes("code");
      return r.includes("bench") || r.includes("dataset") || r.includes("industry");
    });

    el.innerHTML = `
      <div class="sec-head">
        <h2 class="sec-title">📄 ${esc(d.date)} 每日论文清单</h2>
        <a class="sec-link" href="${AWESOME_REPO}" target="_blank" rel="noopener">完整仓库 Awesome-Spatial-Video-Generation ↗</a>
      </div>
      <div class="filter-row">
        ${filters.map((f) => `<button class="filter-pill ${state.paperFilter === f.key ? "active" : ""}" data-pf="${f.key}">${f.label}</button>`).join("")}
      </div>
      <div class="cards-list">
        ${filtered.length ? filtered.map((p) => renderPaperCard(p)).join("") : '<div class="empty-state">该分类下暂无条目</div>'}
      </div>
    `;
    el.querySelectorAll("[data-pf]").forEach((b) => {
      b.onclick = () => {
        state.paperFilter = b.dataset.pf;
        renderPapers();
      };
    });
  }

  function renderNews() {
    const d = state.dayData;
    const el = document.getElementById("tab-news");
    const all = (d && d.news) || [];
    const filters = [
      { key: "all", label: `全部 (${all.length})` },
      { key: "spatial", label: "🌐 空间视频 / 世界模型" },
      { key: "agent", label: "🤖 Agentic AI" },
      { key: "tech", label: "💻 科技与安全" },
      { key: "world", label: "🌍 国际头条" },
    ];
    const filtered = all.filter((n) => state.newsFilter === "all" || newsCatBadge(n.category).key === state.newsFilter);

    el.innerHTML = `
      <div class="sec-head">
        <h2 class="sec-title">📰 ${esc(d.date)} 全球头条与 AI / Agent 动态</h2>
      </div>
      <div class="filter-row">
        ${filters.map((f) => `<button class="filter-pill ${state.newsFilter === f.key ? "active" : ""}" data-nf="${f.key}">${f.label}</button>`).join("")}
      </div>
      <div class="cards-list">
        ${filtered.length ? filtered.map((n) => renderNewsCard(n)).join("") : '<div class="empty-state">该板块下暂无新闻</div>'}
      </div>
    `;
    el.querySelectorAll("[data-nf]").forEach((b) => {
      b.onclick = () => {
        state.newsFilter = b.dataset.nf;
        renderNews();
      };
    });
  }

  function renderArchive() {
    const el = document.getElementById("tab-archive");
    const days = (state.manifest && state.manifest.days) || [];
    el.innerHTML = `
      <div class="sec-head">
        <h2 class="sec-title">🗂️ 历史日报归档 (${days.length} 天)</h2>
      </div>
      <div class="archive-grid">
        ${days.map((d) => `
          <article class="archive-card" data-open-date="${esc(d.date)}">
            <div class="item-top">
              <span class="archive-date">${esc(d.date)}</span>
              ${d.date === state.currentDate ? '<span class="badge blue">当前查看</span>' : ""}
            </div>
            <div class="links-row">
              <span class="badge blue">📄 ${d.papers_count} 篇论文</span>
              <span class="badge amber">📰 ${d.news_count} 条新闻</span>
            </div>
            <div class="archive-preview">${esc(d.headline || "点击查看当日完整精选与新闻")}</div>
          </article>
        `).join("")}
      </div>
    `;
    el.querySelectorAll("[data-open-date]").forEach((c) => {
      c.onclick = () => loadDay(c.dataset.openDate, true);
    });
  }

  function renderSearch() {
    const q = state.query.trim();
    const sv = document.getElementById("search-view");
    const panels = document.querySelectorAll(".tab-panel");
    document.getElementById("clear-search").classList.toggle("hidden", !q);

    if (!q) {
      sv.classList.add("hidden");
      switchTab(state.tab, false);
      return;
    }

    panels.forEach((p) => p.classList.add("hidden"));
    sv.classList.remove("hidden");
    const ql = q.toLowerCase();
    const hits = state.archive.filter((item) => {
      const hay = [item.method, item.title, item.summary, item.takeaway, item.arxiv_id, item.route, item.subroute, item.category, item.source, item.date]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(ql);
    });
    const paperHits = hits.filter((x) => x.kind === "paper");
    const newsHits = hits.filter((x) => x.kind === "news");

    sv.innerHTML = `
      <div class="sec-head">
        <h2 class="sec-title">🔍 全历史检索结果：“${esc(q)}” (${hits.length} 条)</h2>
        <button class="sec-link" id="exit-search">返回当日视图</button>
      </div>
      ${hits.length ? `
        <div class="split-grid">
          <div>
            <div class="sec-head"><h3 class="sec-title" style="font-size:18px;">📄 匹配论文 (${paperHits.length})</h3></div>
            <div class="cards-list">
              ${paperHits.length ? paperHits.map((p) => renderPaperCard(p, q, true)).join("") : '<div class="empty-state">无匹配论文</div>'}
            </div>
          </div>
          <div>
            <div class="sec-head"><h3 class="sec-title" style="font-size:18px;">📰 匹配新闻 (${newsHits.length})</h3></div>
            <div class="cards-list">
              ${newsHits.length ? newsHits.map((n) => renderNewsCard(n, q, true)).join("") : '<div class="empty-state">无匹配新闻</div>'}
            </div>
          </div>
        </div>
      ` : '<div class="empty-state">未在历史归档中找到匹配项，试试方法名、arXiv 号或关键词（如 World Labs、Agent、3DGS）。</div>'}
    `;
    document.getElementById("exit-search").onclick = () => {
      state.query = "";
      document.getElementById("global-search").value = "";
      renderSearch();
    };
  }

  function switchTab(tabName, clearSearch = true) {
    state.tab = tabName;
    if (clearSearch && state.query) {
      state.query = "";
      document.getElementById("global-search").value = "";
      document.getElementById("search-view").classList.add("hidden");
      document.getElementById("clear-search").classList.add("hidden");
    }
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabName));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("hidden", p.id !== `tab-${tabName}`));
  }

  async function loadDay(dateStr, goOverview = false) {
    state.currentDate = dateStr;
    const resp = await fetch(`data/days/${encodeURIComponent(dateStr)}.json?t=${Date.now()}`);
    state.dayData = await resp.json();
    document.getElementById("cnt-papers").textContent = (state.dayData.papers || []).length;
    document.getElementById("cnt-news").textContent = (state.dayData.news || []).length;
    document.getElementById("cnt-archive").textContent = state.manifest.days.length;
    renderDateSelect();
    renderOverview();
    renderPapers();
    renderNews();
    renderArchive();
    if (goOverview) switchTab("overview");
  }

  async function init() {
    try {
      const [mResp, aResp] = await Promise.all([
        fetch(`data/manifest.json?t=${Date.now()}`),
        fetch(`data/archive.json?t=${Date.now()}`),
      ]);
      state.manifest = await mResp.json();
      state.archive = await aResp.json();
      renderStats();
      const params = new URLSearchParams(location.search);
      const reqDate = params.get("date");
      const initDate = (reqDate && state.manifest.days.some((d) => d.date === reqDate))
        ? reqDate
        : state.manifest.latest_date;
      await loadDay(initDate, false);
      switchTab("overview", false);
    } catch (err) {
      document.getElementById("tab-overview").innerHTML =
        `<div class="empty-state">数据加载失败：${esc(err.message)}</div>`;
    }
  }

  // Event wiring
  document.querySelectorAll(".tab-btn").forEach((b) => {
    b.onclick = () => switchTab(b.dataset.tab);
  });
  document.getElementById("date-select").onchange = (e) => loadDay(e.target.value, false);
  const searchEl = document.getElementById("global-search");
  searchEl.addEventListener("input", (e) => {
    state.query = e.target.value;
    renderSearch();
  });
  document.getElementById("clear-search").onclick = () => {
    state.query = "";
    searchEl.value = "";
    renderSearch();
    searchEl.focus();
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement !== searchEl && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      searchEl.focus();
    } else if (e.key === "Escape" && state.query) {
      state.query = "";
      searchEl.value = "";
      renderSearch();
    }
  });

  init();
})();
