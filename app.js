(() => {
  const AWESOME_REPO = "https://github.com/yihangtao/Awesome-Spatial-Video-Generation";
  const state = {
    manifest: null,
    archive: [],
    currentDate: null,
    dayData: null,
    tab: "papers",
    paperFilter: "all",
    newsFilter: "all",
    searchScope: "all",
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

  const compactLinkLabel = (label, url) => {
    const u = String(url || "").toLowerCase();
    if (u.includes("arxiv.org")) return "arXiv";
    if (u.includes("github.com")) return "GitHub";
    if (u.includes("36kr.com")) return "36氪";
    if (u.includes("wallstreetcn.com")) return "华尔街见闻";
    if (u.includes("qbitai.com")) return "量子位";
    if (u.includes("ithome.com")) return "IT之家";
    if (u.includes("sspai.com")) return "少数派";
    if (u.includes("huxiu.com")) return "虎嗅";
    if (u.includes("infoq.cn")) return "InfoQ";
    if (u.includes("openai.com")) return "OpenAI";
    if (u.includes("huggingface.co")) return "HuggingFace";
    if (u.includes("nytimes.com")) return "NYT";
    if (u.includes("bbc.co")) return "BBC";
    if (u.includes("techcrunch.com")) return "TechCrunch";
    if (u.includes("theverge.com")) return "The Verge";
    if (u.includes("simonwillison.net")) return "Simon Willison";
    if (u.includes("worldlabs.ai")) return "World Labs";
    if (u.includes("hunyuan.tencent.com")) return "Hunyuan 3D";
    const clean = String(label || "原文").trim();
    return clean.length > 16 ? "阅读原文" : clean;
  };

  // Theme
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

  const routeMeta = (route) => {
    const r = String(route || "").toLowerCase();
    if (r.includes("video")) return { cls: "blue", cardCls: "video", label: "🎥 Spatial Video", key: "video" };
    if (r.includes("recon") || r.includes("refin")) return { cls: "green", cardCls: "recon", label: "🏗️ Generative Recon", key: "recon" };
    if (r.includes("agent") || r.includes("code")) return { cls: "purple", cardCls: "agent", label: "🤖 Agentic World", key: "agent" };
    return { cls: "amber", cardCls: "bench", label: "📊 Benchmarks & Frontier", key: "bench" };
  };

  const newsCatMeta = (cat) => {
    const c = String(cat || "").toLowerCase();
    if (c.includes("spatial") || c.includes("空间")) return { cls: "blue", label: "🌐 空间视频 / 世界模型", key: "spatial" };
    if (c.includes("agent")) return { cls: "purple", label: "🤖 Agentic AI", key: "agent" };
    if (c === "cn" || c.includes("国内") || c.includes("财经")) return { cls: "cn", label: "🇨🇳 国内科技与财经", key: "cn" };
    if (c.includes("tech") || c.includes("科技")) return { cls: "amber", label: "💻 全球科技与安全", key: "tech" };
    return { cls: "green", label: "🌍 国际头条", key: "world" };
  };

  const renderPaperCard = (p, q = "", showDate = false) => {
    const rm = routeMeta(p.route);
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
    links.push(`<a class="link-chip" href="${AWESOME_REPO}" target="_blank" rel="noopener">Awesome ↗</a>`);

    return `
      <article class="paper-card ${rm.cardCls}">
        <div class="item-top">
          <span class="badge ${rm.cls}">${rm.label}</span>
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
    const cm = newsCatMeta(n.category);
    const rawLinks = n.links && n.links.length ? n.links : (n.url ? [{ label: n.source || "原文", url: n.url }] : []);
    const seenLbl = new Set();
    const compactLinks = rawLinks.map((l) => {
      let lbl = compactLinkLabel(l.label, l.url);
      if (seenLbl.has(lbl)) lbl = "报道";
      seenLbl.add(lbl);
      return `<a class="link-chip" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(lbl)} ↗</a>`;
    });

    return `
      <article class="news-card">
        <div class="item-top">
          <span class="badge ${cm.cls}">${cm.label}</span>
          ${n.source ? `<span class="badge mono">${esc(compactLinkLabel(n.source, rawLinks[0] && rawLinks[0].url))}</span>` : ""}
          ${showDate && n.date ? `<span class="item-date-tag">${esc(n.date)}</span>` : ""}
        </div>
        <div class="item-method">${highlight(n.title, q)}</div>
        ${n.summary ? `<div class="item-summary">${highlight(n.summary, q)}</div>` : ""}
        ${compactLinks.length ? `<div class="links-row">${compactLinks.join("")}</div>` : ""}
      </article>`;
  };

  function renderStats() {
    const m = state.manifest;
    if (!m) return;
    document.getElementById("stats-strip").innerHTML = `
      <span>归档 <b>${m.days.length}</b> 天</span>
      <span>论文 <b>${m.total_papers}</b> 篇</span>
      <span>资讯 <b>${m.total_news}</b> 条</span>
      <span>更新 <b>${esc(m.updated_at)}</b></span>
    `;
  }

  function renderDateSelect() {
    const sel = document.getElementById("date-select");
    sel.innerHTML = state.manifest.days
      .map((d) => `<option value="${esc(d.date)}" ${d.date === state.currentDate ? "selected" : ""}>${esc(d.date)}</option>`)
      .join("");
  }

  function renderPapersChannel() {
    const d = state.dayData;
    const el = document.getElementById("tab-papers");
    const all = (d && d.papers) || [];
    const paperHls = (d && (d.paper_highlights || (d.highlights || []).filter((h) => h.kind !== "news" && !String(h.tag || "").includes("热点")))) || [];

    const filters = [
      { key: "all", label: `全部论文 (${all.length})` },
      { key: "video", label: `🎥 Spatial Video (${all.filter((p) => routeMeta(p.route).key === "video").length})` },
      { key: "recon", label: `🏗️ Generative Recon (${all.filter((p) => routeMeta(p.route).key === "recon").length})` },
      { key: "agent", label: `🤖 Agentic World (${all.filter((p) => routeMeta(p.route).key === "agent").length})` },
      { key: "bench", label: `📊 Benchmarks (${all.filter((p) => routeMeta(p.route).key === "bench").length})` },
    ];
    const filtered = all.filter((p) => state.paperFilter === "all" || routeMeta(p.route).key === state.paperFilter);

    const hlHtml = paperHls.length ? `
      <div class="sub-heading">🌟 今日深度精读论文 (${paperHls.length})</div>
      <div class="spotlight-grid">
        ${paperHls.map((h, idx) => {
          const kind = h.kind || "video";
          const links = (h.links || []).map((l) => `<a class="link-chip" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(compactLinkLabel(l.label, l.url))} ↗</a>`).join("");
          return `
            <article class="spot-card ${esc(kind)}">
              <div class="spot-top">
                <span class="spot-num">PAPER ${String(idx + 1).padStart(2, "0")}</span>
                ${h.arxiv_id ? `<span class="badge mono">arXiv:${esc(h.arxiv_id)}</span>` : `<span class="badge blue">精选</span>`}
              </div>
              <div class="spot-title">${esc(h.title)}</div>
              <div class="spot-body">${esc(h.summary)}</div>
              ${links ? `<div class="links-row">${links}</div>` : ""}
            </article>`;
        }).join("")}
      </div>` : "";

    el.innerHTML = `
      <div class="channel-banner">
        <div>
          <h2 class="channel-heading">📄 每日精选论文 · ${esc(d.date)}</h2>
          <p class="channel-sub">聚焦三大技术路线：Spatial Video Generation · Generative 3D/4D Reconstruction · Agentic World Generation</p>
        </div>
        <a class="cta-link" href="${AWESOME_REPO}" target="_blank" rel="noopener">完整 Awesome 仓库 ↗</a>
      </div>
      ${hlHtml}
      <div class="sub-heading">📚 当日收录清单 (${filtered.length})</div>
      <div class="filter-row">
        ${filters.map((f) => `<button class="filter-pill ${state.paperFilter === f.key ? "active" : ""}" data-pf="${f.key}">${f.label}</button>`).join("")}
      </div>
      <div class="papers-grid">
        ${filtered.length ? filtered.map((p) => renderPaperCard(p)).join("") : '<div class="empty-state">该技术路线下当日暂无新增论文</div>'}
      </div>
    `;
    el.querySelectorAll("[data-pf]").forEach((b) => {
      b.onclick = () => {
        state.paperFilter = b.dataset.pf;
        renderPapersChannel();
      };
    });
  }

  function renderNewsChannel() {
    const d = state.dayData;
    const el = document.getElementById("tab-news");
    const all = (d && d.news) || [];
    const newsHls = (d && (d.news_highlights || (d.highlights || []).filter((h) => h.kind === "news" || String(h.tag || "").includes("热点") || String(h.tag || "").includes("动态")))) || [];

    const filters = [
      { key: "all", label: `全部资讯 (${all.length})` },
      { key: "spatial", label: `🌐 空间 / 世界模型 (${all.filter((n) => newsCatMeta(n.category).key === "spatial").length})` },
      { key: "agent", label: `🤖 Agentic AI (${all.filter((n) => newsCatMeta(n.category).key === "agent").length})` },
      { key: "cn", label: `🇨🇳 国内科技与财经 (${all.filter((n) => newsCatMeta(n.category).key === "cn").length})` },
      { key: "tech", label: `💻 全球科技与安全 (${all.filter((n) => newsCatMeta(n.category).key === "tech").length})` },
      { key: "world", label: `🌍 国际头条 (${all.filter((n) => newsCatMeta(n.category).key === "world").length})` },
    ];
    const filtered = all.filter((n) => state.newsFilter === "all" || newsCatMeta(n.category).key === state.newsFilter);

    const hlHtml = newsHls.length ? `
      <div class="sub-heading">🔥 今日焦点速评 (${newsHls.length})</div>
      <div class="spotlight-grid">
        ${newsHls.map((h, idx) => {
          const links = (h.links || []).map((l) => `<a class="link-chip" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(compactLinkLabel(l.label, l.url))} ↗</a>`).join("");
          return `
            <article class="spot-card news">
              <div class="spot-top">
                <span class="spot-num">NEWS ${String(idx + 1).padStart(2, "0")}</span>
                <span class="badge amber">${esc(h.tag || "焦点")}</span>
              </div>
              <div class="spot-title">${esc(h.title)}</div>
              <div class="spot-body">${esc(h.summary)}</div>
              ${links ? `<div class="links-row">${links}</div>` : ""}
            </article>`;
        }).join("")}
      </div>` : "";

    el.innerHTML = `
      <div class="channel-banner">
        <div>
          <h2 class="channel-heading">📰 每日全球与国内 AI / 科技头条 · ${esc(d.date)}</h2>
          <p class="channel-sub">聚合 36氪 · 华尔街见闻 · 量子位 · IT之家 · 虎嗅 · 少数派 · OpenAI · HuggingFace · NYT · BBC · TechCrunch · HN</p>
        </div>
      </div>
      ${hlHtml}
      <div class="sub-heading">📡 分类资讯流 (${filtered.length})</div>
      <div class="filter-row">
        ${filters.map((f) => `<button class="filter-pill ${state.newsFilter === f.key ? "active" : ""}" data-nf="${f.key}">${f.label}</button>`).join("")}
      </div>
      <div class="news-grid">
        ${filtered.length ? filtered.map((n) => renderNewsCard(n)).join("") : '<div class="empty-state">该频道下当日暂无新闻</div>'}
      </div>
    `;
    el.querySelectorAll("[data-nf]").forEach((b) => {
      b.onclick = () => {
        state.newsFilter = b.dataset.nf;
        renderNewsChannel();
      };
    });
  }

  function renderArchiveChannel() {
    const el = document.getElementById("tab-archive");
    const days = (state.manifest && state.manifest.days) || [];
    el.innerHTML = `
      <div class="channel-banner">
        <div>
          <h2 class="channel-heading">🗂️ 历史日报归档 (${days.length} 天)</h2>
          <p class="channel-sub">按日期回溯往期学术论文与国内外 AI 新闻，论文与新闻独立入口</p>
        </div>
      </div>
      <div class="archive-grid">
        ${days.map((d) => `
          <article class="archive-card">
            <div class="item-top">
              <span class="archive-date">${esc(d.date)}</span>
              ${d.date === state.currentDate ? '<span class="badge blue">当前选中</span>' : ""}
            </div>
            <div class="links-row">
              <span class="badge blue">📄 ${d.papers_count} 篇论文</span>
              <span class="badge amber">📰 ${d.news_count} 条新闻</span>
            </div>
            <div class="archive-preview">${esc(d.headline || "包含当日精选论文与国内外热点新闻")}</div>
            <div class="archive-actions">
              <button class="arch-btn" data-open-date="${esc(d.date)}" data-open-tab="papers">📄 看当日论文 →</button>
              <button class="arch-btn" data-open-date="${esc(d.date)}" data-open-tab="news">📰 看当日新闻 →</button>
            </div>
          </article>
        `).join("")}
      </div>
    `;
    el.querySelectorAll("[data-open-date]").forEach((btn) => {
      btn.onclick = () => loadDay(btn.dataset.openDate, btn.dataset.openTab);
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
    const allHits = state.archive.filter((item) => {
      const hay = [item.method, item.title, item.summary, item.takeaway, item.arxiv_id, item.route, item.subroute, item.category, item.source, item.date]
        .filter(Boolean).join(" ").toLowerCase();
      return hay.includes(ql);
    });
    const paperHits = allHits.filter((x) => x.kind === "paper");
    const newsHits = allHits.filter((x) => x.kind === "news");

    const showPapers = state.searchScope === "all" || state.searchScope === "papers";
    const showNews = state.searchScope === "all" || state.searchScope === "news";

    sv.innerHTML = `
      <div class="channel-banner">
        <div>
          <h2 class="channel-heading">🔍 全历史检索：“${esc(q)}”</h2>
          <p class="channel-sub">共匹配 ${paperHits.length} 篇论文 · ${newsHits.length} 条新闻</p>
        </div>
        <button class="cta-link" id="exit-search" type="button">返回频道</button>
      </div>
      <div class="filter-row">
        <button class="filter-pill ${state.searchScope === "all" ? "active" : ""}" data-sc="all">全部 (${allHits.length})</button>
        <button class="filter-pill ${state.searchScope === "papers" ? "active" : ""}" data-sc="papers">仅看论文 (${paperHits.length})</button>
        <button class="filter-pill ${state.searchScope === "news" ? "active" : ""}" data-sc="news">仅看新闻 (${newsHits.length})</button>
      </div>
      ${showPapers && paperHits.length ? `
        <div class="sub-heading">📄 匹配论文 (${paperHits.length})</div>
        <div class="papers-grid" style="margin-bottom:28px;">
          ${paperHits.map((p) => renderPaperCard(p, q, true)).join("")}
        </div>` : ""}
      ${showNews && newsHits.length ? `
        <div class="sub-heading">📰 匹配新闻 (${newsHits.length})</div>
        <div class="news-grid">
          ${newsHits.map((n) => renderNewsCard(n, q, true)).join("")}
        </div>` : ""}
      ${(!paperHits.length && !newsHits.length) ? '<div class="empty-state">未在历史归档中找到匹配项，试试方法名、arXiv 号或关键词（如 Martel、36氪、Agent）。</div>' : ""}
    `;
    document.getElementById("exit-search").onclick = () => {
      state.query = "";
      document.getElementById("global-search").value = "";
      renderSearch();
    };
    sv.querySelectorAll("[data-sc]").forEach((b) => {
      b.onclick = () => {
        state.searchScope = b.dataset.sc;
        renderSearch();
      };
    });
  }

  function switchTab(tabName, clearSearch = true) {
    state.tab = tabName;
    if (clearSearch && state.query) {
      state.query = "";
      document.getElementById("global-search").value = "";
      document.getElementById("search-view").classList.add("hidden");
      document.getElementById("clear-search").classList.add("hidden");
    }
    document.querySelectorAll(".ch-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabName));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("hidden", p.id !== `tab-${tabName}`));
  }

  async function loadDay(dateStr, targetTab = null) {
    state.currentDate = dateStr;
    const resp = await fetch(`data/days/${encodeURIComponent(dateStr)}.json?t=${Date.now()}`);
    state.dayData = await resp.json();
    document.getElementById("cnt-papers").textContent = (state.dayData.papers || []).length;
    document.getElementById("cnt-news").textContent = (state.dayData.news || []).length;
    document.getElementById("cnt-archive").textContent = state.manifest.days.length;
    renderDateSelect();
    renderPapersChannel();
    renderNewsChannel();
    renderArchiveChannel();
    if (targetTab) switchTab(targetTab);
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
      const reqTab = params.get("tab");
      const initDate = (reqDate && state.manifest.days.some((d) => d.date === reqDate))
        ? reqDate
        : state.manifest.latest_date;
      await loadDay(initDate, (reqTab === "news" || reqTab === "archive") ? reqTab : "papers");
    } catch (err) {
      document.getElementById("tab-papers").innerHTML =
        `<div class="empty-state">数据加载失败：${esc(err.message)}</div>`;
    }
  }

  document.querySelectorAll(".ch-btn").forEach((b) => {
    b.onclick = () => switchTab(b.dataset.tab);
  });
  document.getElementById("date-select").onchange = (e) => loadDay(e.target.value, null);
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
