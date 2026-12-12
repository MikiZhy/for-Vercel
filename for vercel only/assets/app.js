const IS_RENDER = location.hostname.endsWith('.onrender.com');
const API_BASE = '';
function renderSafeLocalUrl(url) {
  return String(url || '');
}
const SITE_NAMES = { 1: "\u6148\u7231\u5FC3\u7075", 2: "\u767E\u79D1\u5168\u96C6", 3: "\u5FC3\u7075\u767E\u79D1" }; const SEARCH_SOURCE_NAMES = { 1: "\u6148\u7231\u5FC3\u7075", 2: "\u767E\u79D1\u5168\u96C6", 3: "\u5FC3\u7075\u767E\u79D1", 4: "\u8D44\u6599\u5927\u5168", 5: "\u7ECF\u6587", 6: "\u767D\u8BDD\u4F5B\u6CD5" }; const SEARCH_SOURCE_IDS = [1, 2, 3, 4, 5, 6]; const STATIC_LINKS = [ { title: "\u8D44\u6599\u5927\u5168", desc: "", url: "/fofa/rm/" }, { title: "\u7ECF\u6587\u5FF5\u8BF5\u5408\u96C6", desc: "", url: "/fofa/jingwen/" }, { title: "\u5404\u7C7B\u4E13\u9898\u4E00\u952E\u7545\u542C", desc: "", url: "/fofa/t.php" }, { title: "\u89C6\u9891\u70B9\u64AD", desc: "", url: "/fofa/vpl.php" } ]; function escapeHtml(value) { return String(value ?? "") .replace(/&/g, "&amp;") .replace(/</g, "&lt;") .replace(/>/g, "&gt;") .replace(/"/g, "&quot;") .replace(/'/g, "&#039;"); } function highlightSearchText(value, query) { let html = escapeHtml(value); const words = String(query || "") .trim() .split(/\s+/u) .filter(Boolean) .sort((a, b) => b.length - a.length); if (!words.length) { return html; } words.forEach(word => { const escapedWord = escapeHtml(word); const regexSafe = escapedWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); if (!regexSafe) return; html = html.replace(new RegExp(regexSafe, "giu"), match => `<mark class="search-highlight">${match}</mark>`); }); return html; } function formatDate(timestamp) { const number = Number(timestamp); if (!number) return ""; return new Date(number * 1000) .toLocaleDateString("zh-CN"); } function getRoute() { const raw = location.hash || "#/"; const parts = raw.split("?"); return { path: parts[0], params: new URLSearchParams(parts[1] || "") }; } function normalizeBbcodeUrl(raw) { const value = String(raw || "").trim(); if (value.startsWith("http://") || value.startsWith("https://") || value.startsWith("/") || value.startsWith("#/")) { return value; } return ""; } function parseCommonDiscuzBbcode(message) { let html = String(message || ""); html = html.replace(/\[url=([^\]\r\n]+)\]([\s\S]*?)\[\/url\]/gi, function (full, rawUrl, label) { const url = normalizeBbcodeUrl(rawUrl); if (!url) { return label; } return `<a href="${escapeHtml(url)}">${label}</a>`; }); html = html.replace(/\[url\]([\s\S]*?)\[\/url\]/gi, function (full, rawUrl) { const url = normalizeBbcodeUrl(rawUrl); if (!url) { return rawUrl; } return `<a href="${escapeHtml(url)}">${escapeHtml(rawUrl.trim())}</a>`; }); html = html.replace(/\[align=(left|center|right)\]([\s\S]*?)\[\/align\]/gi, function (full, align, content) { return `<div class="discuz-align-${String(align).toLowerCase()}">${content}</div>`; }); return html; } function getLegacySiteFromPath(pathname) { const path = String(pathname || "").toLowerCase(); if (path.includes("/fofa/bbs/")) return 1; if (path.includes("/fofa/bkqj/")) return 2; if (path.includes("/fofa/xlbk/")) return 3; return 0; } function makeSpaPostUrl(site, tid) { return `${location.origin}/#/${site}/${tid}`; } function normalizeLegacyDestination(raw, currentSite = 0, absoluteSpa = false) { const value = String(raw || "").trim(); if (!value) return value; try { const absolute = new URL(value, location.href); const path = absolute.pathname.toLowerCase(); if (path === "/caapp" || path.startsWith("/caapp/") || path === "/appxz" || path.startsWith("/appxz/")) { return absolute.pathname + absolute.search + absolute.hash; } const siteFromPath = getLegacySiteFromPath(absolute.pathname); const rootForum = /\/forum\.php$/i.test(absolute.pathname) && !absolute.pathname.toLowerCase().includes("/fofa/"); const targetSite = siteFromPath || currentSite || (rootForum ? 1 : 0); if (path === "/portal.php" || /\/fofa\/bbs\/portal\.php$/i.test(path)) { return absoluteSpa ? `${location.origin}/#/` : "#/"; } const mod = absolute.searchParams.get("mod"); const fid = absolute.searchParams.get("fid"); const tid = absolute.searchParams.get("tid"); if (/\/forum\.php$/i.test(absolute.pathname) && targetSite) { if (mod === "forumdisplay" && fid && /^\d+$/.test(fid)) { return absoluteSpa ? `${location.origin}/#/${targetSite}/f/${fid}` : `#/${targetSite}/f/${fid}`; } if (tid && /^\d+$/.test(tid)) { return absoluteSpa ? `${location.origin}/#/${targetSite}/${tid}` : `#/${targetSite}/${tid}`; } } const seoMatch = absolute.pathname.match(/\/thread-(\d+)-[^/]*\.html$/i); if (seoMatch && targetSite) { return absoluteSpa ? `${location.origin}/#/${targetSite}/${seoMatch[1]}` : `#/${targetSite}/${seoMatch[1]}`; } return value; } catch (error) { return value; } } function rewriteLegacyLinks(root, currentSite = 0, baseUrl = location.href, insideFrame = false) { if (!root) return; root .querySelectorAll("a[href]") .forEach(anchor => { const original = anchor.getAttribute("href") || ""; if (!original || original.startsWith("javascript:") || original.startsWith("mailto:") || original.startsWith("tel:")) { return; } try { const normalized = normalizeLegacyDestination(original, currentSite, insideFrame); if (normalized !== original) { anchor.setAttribute("href", normalized); if (insideFrame) { anchor.setAttribute("target", "_top"); } return; } const absolute = new URL(original, baseUrl); const siteFromPath = getLegacySiteFromPath(absolute.pathname); const tid = absolute.searchParams.get("tid"); const mod = absolute.searchParams.get("mod"); if (tid && /^\d+$/.test(tid) && (mod === "viewthread" || /\/forum\.php$/i.test(absolute.pathname))) { const targetSite = siteFromPath || currentSite; if (targetSite) { if (insideFrame) { anchor.setAttribute("href", makeSpaPostUrl(targetSite, tid)); anchor.setAttribute("target", "_top"); } else { anchor.setAttribute("href", `#/${targetSite}/${tid}`); } return; } } const seoMatch = absolute.pathname.match(/\/thread-(\d+)-[^/]*\.html$/i); if (seoMatch) { const targetSite = siteFromPath || currentSite; if (targetSite) { if (insideFrame) { anchor.setAttribute("href", makeSpaPostUrl(targetSite, seoMatch[1])); anchor.setAttribute("target", "_top"); } else { anchor.setAttribute("href", `#/${targetSite}/${seoMatch[1]}`); } return; } } if (absolute.pathname.startsWith("/fofa/")) { const local = absolute.pathname + absolute.search + absolute.hash; anchor.setAttribute("href", renderSafeLocalUrl(local)); } } catch (error) { } }); } function cleanPostMessage(message, { site = 0, tid = 0 } = {}) { const template = document.createElement("template"); template.innerHTML = parseCommonDiscuzBbcode(message); template.content .querySelectorAll("script") .forEach(el => el.remove()); template.content .querySelectorAll("#my-chat-btn, #my-chat-tip, #my-chat-wrapper") .forEach(el => el.remove()); template.content .querySelectorAll("iframe") .forEach(frame => { const src = frame.getAttribute("src") || ""; const lower = src.toLowerCase(); if (lower.includes("/fofa/bbs/end.html")) { frame.remove(); return; } if (lower.includes("dify.")) { frame.remove(); return; } let localSrc = ""; try { const absolute = new URL(src, location.origin); const pos = absolute.pathname.indexOf("/fofa/"); if (pos !== -1) { localSrc = absolute.pathname.substring(pos) + absolute.search + absolute.hash; } } catch (error) { const pos = src.indexOf("/fofa/"); if (pos !== -1) { localSrc = src.substring(pos); } } if (localSrc) { frame.setAttribute("src", localSrc); frame.classList.add("embedded-source-frame"); frame.removeAttribute("height"); frame.removeAttribute("width"); frame.removeAttribute("scrolling"); frame.removeAttribute("frameborder"); frame.removeAttribute("onload"); frame.style.width = "100%"; frame.style.border = "0"; frame.style.display = "block"; frame.style.minHeight = "600px"; frame.style.background = "#fff"; return; } const p = document.createElement("p"); p.className = "embedded-external"; const a = document.createElement("a"); a.href = src; a.target = "_blank"; a.rel = "noopener"; a.textContent = "\u6253\u5F00\u5D4C\u5165\u9875\u9762"; p.appendChild(a); frame.replaceWith(p); }); template.content .querySelectorAll("p") .forEach(p => { const text = (p.textContent || "") .replace(/\u00a0/g, "") .trim(); const meaningful = p.querySelector("img, audio, video, iframe, table, section, div, a"); if (!text && !meaningful) { p.remove(); } }); rewriteLegacyLinks(template.content, site, location.href, false); return template.innerHTML; } function resizeEmbeddedFrame(frame, site = 0) { if (!frame) return; try { const doc = frame.contentDocument || frame.contentWindow.document; if (!doc) return; rewriteLegacyLinks(doc, site, frame.src, true); const body = doc.body; const html = doc.documentElement; if (!body || !html) return; const height = Math.max(body.scrollHeight, body.offsetHeight, html.clientHeight, html.scrollHeight, html.offsetHeight); if (height > 0) { frame.style.height = Math.max(height + 20, 600) + "px"; } } catch (error) { } } function initEmbeddedFrames(site = 0) { const frames = document.querySelectorAll("#post-content iframe.embedded-source-frame"); frames.forEach(frame => { const resize = () => { resizeEmbeddedFrame(frame, site); setTimeout(() => resizeEmbeddedFrame(frame, site), 300); setTimeout(() => resizeEmbeddedFrame(frame, site), 1200); }; frame.addEventListener("load", resize); if (frame.contentDocument && frame.contentDocument.readyState === "complete") { resize(); } }); } function renderSpecialChatbotPost(site, tid) { if (Number(site) !== 1 || Number(tid) !== 53985) { return; } const content = document.getElementById("post-content"); if (!content) return; const wrap = document.createElement("div"); wrap.className = "special-chatbot-entry"; wrap.innerHTML = ` <div id="my-chat-tip" style=" position:fixed; right:90px; bottom:24px; background:#f5d372; color:#a51000; border:2px solid #e6ac00; padding:8px 12px; border-radius:12px; box-shadow:0 4px 12px rgba(0,0,0,.15); font-size:15px; font-weight:bold; z-index:2147483647; "> \u2764\uFE0F\u5E08\u5144\u597D\uFF0C\u6211\u662F\u5728\u7EBF\u7B54\u7591\u52A9\u624B\uFF01 </div> <div id="my-chat-btn" style=" position:fixed; right:20px; bottom:20px; width:60px; height:60px; border-radius:50%; overflow:hidden; z-index:2147483647; cursor:pointer; "> <img src="https://static.wixstatic.com/media/89bcb8_302ea5b1b73c4c6d916c0686e36c3764~mv2.png" alt="chat" style=" width:100%; height:100%; object-fit:cover; "> </div> <div id="my-chat-wrapper" style=" display:none; position:fixed; right:20px; bottom:90px; width:24rem; max-width:calc(100vw - 40px); height:40rem; max-height:calc(100vh - 120px); border-radius:12px; box-shadow:0 0 10px rgba(0,0,0,.2); z-index:2147483647; overflow:hidden; background:#fff; "> <div id="my-chat-close" style=" position:absolute; top:5px; right:8px; z-index:2147483648; cursor:pointer; font-size:20px; font-weight:bold; color:#666; "> \u00D7 </div> <iframe src="https://dify.mercuremacarthur.pics/chat/UANAvSN6caoeuTvP" title="\u5728\u7EBF\u7B54\u7591\u52A9\u624B" style=" width:100%; height:100%; border:none; "> </iframe> </div> `; content.appendChild(wrap); const chatBtn = document.getElementById("my-chat-btn"); const chatWrapper = document.getElementById("my-chat-wrapper"); const chatClose = document.getElementById("my-chat-close"); const tip = document.getElementById("my-chat-tip"); if (chatBtn && chatWrapper) { chatBtn.onclick = () => { chatWrapper.style.display = chatWrapper.style.display === "block" ? "none" : "block"; }; } if (chatClose && chatWrapper) { chatClose.onclick = () => { chatWrapper.style.display = "none"; }; } if (tip) { setTimeout(() => { if (tip.isConnected) { tip.remove(); } }, 8000); } if (window.matchMedia("(max-width: 767px)").matches) { if (chatWrapper) { chatWrapper.style.left = "0"; chatWrapper.style.top = "0"; chatWrapper.style.right = "0"; chatWrapper.style.bottom = "10%"; chatWrapper.style.width = "100%"; chatWrapper.style.maxWidth = "100%"; chatWrapper.style.height = "90%"; chatWrapper.style.maxHeight = "90%"; chatWrapper.style.borderRadius = "12px 12px 0 0"; } } } function goTo(url) { if (!url) return; const target = normalizeLegacyDestination(url, 0, false); if (target.startsWith("#/")) { location.hash = target.substring(1); return; } location.href = target; } function makeNavLink(item, extraClass = "") { const url = item.url || ""; if (url.startsWith("#/")) { return ` <a class="nav-item ${extraClass}" href="${escapeHtml(url)}"> `; } return ` <a class="nav-item ${extraClass}" href="${escapeHtml(url)}"> `; } function ensureSearchStyles() { if (document.getElementById("searchUiStyles")) return; const style = document.createElement("style"); style.id = "searchUiStyles"; style.textContent = ` .search-page-wrap { max-width: 860px; margin: 0 auto; } .search-back-row { margin: 2px 0 18px; } .search-back-link { display: inline-flex; align-items: center; gap: 6px; color: #A51000; font-size: 16px; font-weight: 750; text-decoration: none; } .search-back-link:hover { text-decoration: underline; } .search-hero { padding: 20px; border: 1px solid #ead8b6; border-radius: 16px; background: linear-gradient(180deg, #fffdf8 0%, #fff9ef 100%); box-shadow: 0 8px 24px rgba(104, 69, 32, .055); } .search-hero-title { margin: 0 0 6px; color: #A51000; font-size: 22px; font-weight: 780; letter-spacing: .02em; } .search-hero-subtitle { margin: 0 0 16px; color: #8e7969; font-size: 13px; line-height: 1.65; } .search-page-wrap .home-search-wrap { margin: 0; max-width: none; } .search-scope-card { margin-top: 14px; padding: 14px 15px 15px; border: 1px solid #ebddc8; border-radius: 13px; background: rgba(255,255,255,.78); } .search-scope-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 11px; } .search-scope-title { color: #725240; font-size: 13px; font-weight: 760; } .search-mode-note { color: #9a8372; font-size: 12px; white-space: nowrap; } .search-source-pills { display: flex; flex-wrap: wrap; gap: 9px; } .search-source-pill { min-height: 38px; padding: 8px 15px; border: 1px solid #dfc98f; border-radius: 999px; background: #fffdf7; color: #6f5847; font-size: 14px; font-weight: 680; line-height: 1; cursor: pointer; transition: transform .12s ease, background .12s ease, border-color .12s ease, box-shadow .12s ease, color .12s ease; } .search-source-pill:hover { transform: translateY(-1px); border-color: #c9a202; box-shadow: 0 4px 10px rgba(120, 86, 24, .08); } .search-source-pill.active { border-color: #b18b00; background: #fff0b8; color: #7b5400; box-shadow: inset 0 0 0 1px rgba(201,162,2,.14), 0 3px 9px rgba(120,86,24,.07); } .search-source-pill.all.active { border-color: #A51000; background: #A51000; color: #fff; box-shadow: 0 4px 12px rgba(165,16,0,.14); } .search-selection-tip { display: none; margin-top: 10px; padding: 8px 11px; border-radius: 9px; background: #fff2ed; color: #a53b28; font-size: 12px; } .search-selection-tip.show { display: block; } .search-result-shell { margin-top: 18px; } .search-count-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0 2px 10px; color: #8c7668; font-size: 13px; } .search-result { transition: transform .12s ease, box-shadow .12s ease, border-color .12s ease, background .12s ease; } .search-result:hover { transform: translateY(-1px); border-color: #ddc69a; box-shadow: 0 7px 18px rgba(86, 55, 30, .055); } .search-source { display: inline-flex; align-items: center; min-height: 24px; padding: 4px 9px; margin-bottom: 7px; border-radius: 999px; background: #fff6d8; color: #836200; font-size: 11px; font-weight: 760; } .search-empty-pretty, .search-error-pretty { padding: 34px 22px; border: 1px solid #eadcc9; border-radius: 14px; background: #fff; text-align: center; } .search-empty-pretty strong, .search-error-pretty strong { display: block; margin-bottom: 7px; color: #A51000; font-size: 18px; } .search-empty-pretty span, .search-error-pretty span { color: #927f72; font-size: 13px; line-height: 1.65; } .search-more-btn { min-width: 132px; height: 43px; padding: 0 22px; border: 1px solid #c9a202; border-radius: 999px; background: #fff4c9; color: #725319; font-weight: 720; cursor: pointer; box-shadow: 0 4px 10px rgba(120,86,24,.06); } .search-more-btn:hover { background: #ffefad; } .search-more-btn:disabled { opacity: .62; cursor: default; } .search-highlight { padding: 0 .08em; border-radius: 3px; background: #ffe58a; color: #8e220f; font-weight: 760; box-decoration-break: clone; -webkit-box-decoration-break: clone; } @media (max-width: 720px) { .search-hero { padding: 14px 12px; border-radius: 13px; } .search-hero-title { font-size: 19px; } .search-hero-subtitle { margin-bottom: 12px; } .search-scope-card { padding: 12px; } .search-scope-head { align-items: flex-start; flex-direction: column; gap: 3px; } .search-source-pills { gap: 7px; } .search-source-pill { min-height: 36px; padding: 7px 12px; font-size: 13px; } .search-count-bar { align-items: flex-start; flex-direction: column; gap: 3px; margin-bottom: 12px; font-size: 13px; line-height: 1.55; } /* * \u624B\u673A\u7AEF\u641C\u7D22\u7ED3\u679C\uFF1A * \u63D0\u9AD8\u6807\u9898\u3001\u6458\u8981\u548C\u6765\u6E90\u6807\u7B7E\u53EF\u8BFB\u6027\uFF0C * \u540C\u65F6\u4FDD\u7559\u8DB3\u591F\u7559\u767D\uFF0C\u907F\u514D\u4E00\u5C4F\u5185\u5BB9\u8FC7\u4E8E\u62E5\u6324\u3002 */ .search-results { display: grid; gap: 11px; } .search-result { display: block; padding: 15px 14px; border-radius: 13px; } .search-source { min-height: 25px; margin-bottom: 8px; padding: 5px 9px; font-size: 12px; line-height: 1.25; } .search-title { font-size: 17px; font-weight: 760; line-height: 1.55; overflow-wrap: anywhere; } .search-snippet { margin-top: 8px; font-size: 14px; line-height: 1.75; overflow-wrap: anywhere; } .search-meta { margin-top: 9px; font-size: 12px; line-height: 1.55; } .search-more-btn { width: min(100%, 280px); min-height: 46px; font-size: 15px; } } @media (max-width: 380px) { .search-hero { padding: 12px 10px; } .search-source-pill { padding: 7px 10px; font-size: 12px; } .search-result { padding: 14px 12px; } .search-title { font-size: 16px; } .search-snippet { font-size: 13.5px; } } `; document.head.appendChild(style); } function getSelectedSearchSites(fallbackSite = 0) { const active = Array.from(document.querySelectorAll(".search-source-pill[data-site].active")) .map(button => Number(button.dataset.site)) .filter(site => site >= 1 && site <= 6); if (active.length) return active; if (fallbackSite >= 1 && fallbackSite <= 3) { return [fallbackSite]; } return SEARCH_SOURCE_IDS.slice(); } function searchBox(site = 0, value = "", compact = false) { return ` <div class="search-box ${compact ? "search-compact" : ""}"> <input id="searchInput" class="search-input" type="search" value="${escapeHtml(value)}" placeholder="\u5173\u952E\u8BCD\u7528\u7A7A\u683C\u9694\u5F00" onkeydown="if(event.key==='Enter'){runSearch(${site}, 'title')}" > <button class="search-main-btn" onclick="runSearch(${site}, 'title')"> \u641C\u7D22 </button> <button class="search-all-btn" onclick="runSearch(${site}, 'full')"> \u5168\u6587 </button> </div> `; } function runSearch(site = 0, mode = "title") { const input = document.getElementById("searchInput"); if (!input) return; const q = input.value.trim(); if (!q) { input.focus(); return; } let sites = getSelectedSearchSites(site); const tip = document.getElementById("searchSelectionTip"); if (!sites.length) { if (tip) tip.classList.add("show"); return; } if (tip) tip.classList.remove("show"); if (IS_RENDER) { location.hash = `#/?q=${encodeURIComponent(q)}` + `&mode=${encodeURIComponent(mode)}` + `&sites=${encodeURIComponent(sites.join(","))}`; return; } let url = `/search-gate.php?q=${encodeURIComponent(q)}` + `&mode=${encodeURIComponent(mode)}` + `&sites=${encodeURIComponent(sites.join(","))}`; location.href = url; } function setSearchSourceState(site, forceState = null) { const button = document.querySelector(`.search-source-pill[data-site="${site}"]`); if (!button) return; if (forceState === null) { button.classList.toggle("active"); } else { button.classList.toggle("active", Boolean(forceState)); } syncSearchSourceAllButton(); const tip = document.getElementById("searchSelectionTip"); if (tip) { const any = document.querySelector(".search-source-pill[data-site].active"); tip.classList.toggle("show", !any); } } function toggleSearchSource(site) { setSearchSourceState(site, null); } function toggleAllSearchSources() { const allButton = document.getElementById("searchSourceAll"); const currentlyAll = allButton && allButton.classList.contains("active"); SEARCH_SOURCE_IDS.forEach(site => { setSearchSourceState(site, !currentlyAll); }); syncSearchSourceAllButton(); } function syncSearchSourceAllButton() { const allButton = document.getElementById("searchSourceAll"); if (!allButton) return; const selected = document.querySelectorAll(".search-source-pill[data-site].active").length; allButton.classList.toggle("active", selected === SEARCH_SOURCE_IDS.length); } const homeSubCache = new Map(); const homePreparedCache = new Map(); function getHomePreparedKey(site, fid, type) { return `${site}:${fid}:${type}`; } async function resolveFinalHomeUrl(site, item, depth = 0) { if (!item) return ""; const rawUrl = String(item.url || "").trim(); const url = normalizeLegacyDestination(rawUrl, site, false); if (item.redirect || (url && !/^#\/[123]\/f\/\d+$/u.test(url))) { return url; } if (depth >= 5 || !Number(item.fid)) { return url; } try { const data = await fetchHomeSubData(site, Number(item.fid)); const children = Array.isArray(data.children) ? data.children.filter(Boolean) : []; if (!children.length) { return url; } const preferred = children.find(child => { const childUrl = String(child && child.url || "").trim(); return (child && (child.redirect || (childUrl && !/^#\/[123]\/f\/\d+$/u.test(childUrl)))); }) || (children.length === 1 ? children[0] : null); if (!preferred) { return url; } return await resolveFinalHomeUrl(site, preferred, depth + 1); } catch { return url; } } async function prepareFlattenedHomeChildren(site, item) { if (!item || !Number(item.fid)) return []; const cacheKey = getHomePreparedKey(site, Number(item.fid), "flattened"); if (homePreparedCache.has(cacheKey)) { return homePreparedCache.get(cacheKey); } const request = (async () => { const data = await fetchHomeSubData(site, Number(item.fid)); const children = Array.isArray(data.children) ? data.children.slice() : []; if (!children.length) { return []; } const groups = await Promise.all(children.map(async (child) => { if (!child || child.redirect || !Number(child.fid)) { return [child]; } try { const childData = await fetchHomeSubData(site, Number(child.fid)); const grandchildren = Array.isArray(childData.children) ? childData.children : []; return grandchildren.length ? grandchildren : [child]; } catch { return [child]; } })); return groups .flat() .filter(Boolean); })(); homePreparedCache.set(cacheKey, request); try { return await request; } catch (error) { homePreparedCache.delete(cacheKey); throw error; } } function getHomeSubCacheKey(site, fid) { return `${site}:${fid}`; } async function fetchHomeSubData(site, fid) { const key = getHomeSubCacheKey(site, fid); if (homeSubCache.has(key)) { return homeSubCache.get(key); } const request = fetch(`${API_BASE}/api/nav.php?s=${site}&fid=${fid}`, { credentials: "same-origin", cache: "no-store" }) .then(response => response.json()) .then(data => { if (!data || !data.ok) { throw new Error("Sub navigation failed"); } return data; }) .catch(error => { homeSubCache.delete(key); throw error; }); homeSubCache.set(key, request); return request; } function scheduleHomeSubPreload(site, items) { const queue = (Array.isArray(items) ? items : []) .filter(item => item && !item.redirect && Number(item.fid) > 0); if (!queue.length) return; const runBatch = () => { const batch = queue.splice(0, 3); batch.forEach(item => { fetchHomeSubData(site, Number(item.fid)).catch(() => { }); }); if (queue.length) { if ("requestIdleCallback" in window) { requestIdleCallback(runBatch, { timeout: 1200 }); } else { setTimeout(runBatch, 180); } } }; if ("requestIdleCallback" in window) { requestIdleCallback(runBatch, { timeout: 900 }); } else { setTimeout(runBatch, 120); } } function ensureHomeHierarchyStyles() { if (document.getElementById("homeHierarchyStyles")) return; const style = document.createElement("style"); style.id = "homeHierarchyStyles"; style.textContent = `
.home-page .home-sub-row {
  color: #826F5F !important;
  font-weight: 720 !important;
  padding-left: 28px !important;
  position: relative;
}

.home-page .home-sub-row > span:first-child {
  color: #826F5F !important;
}

.home-page .home-sub-row::before {
  content: "";
  position: absolute;
  left: 14px;
  top: 26%;
  width: 2px;
  height: 48%;
  border-radius: 2px;
  background: #C7A66A;
}

.home-page .home-sub-arrow {
  color: #A18A72 !important;
}

.home-page .home-sub-section-title {
  background: #F0E4D4;
  color: #9A7953;
  font-size: 13px;
  font-weight: 720;
  padding: 8px 14px;
}
`; document.head.appendChild(style); } 

// Latest public threads: shared by home and post pages.
const CAXL_LATEST_TTL = 15 * 60 * 1000;
const CAXL_LATEST_CACHE_KEY = "caxl_latest_public_v1";
let caxlLatestCache = null;
let caxlLatestRequest = null;
function validateCaxlLatestItems(items) {
  if (!Array.isArray(items)) throw new Error("Invalid latest list");
  const seen = new Set();
  return items.filter(item => {
    if (!item || Number(item.site) !== 1 || !/^[1-9]\d*$/.test(String(item.tid)) || typeof item.subject !== "string" || seen.has(String(item.tid))) return false;
    seen.add(String(item.tid));
    return true;
  }).slice(0, 50);
}
function getCaxlLatestCache() {
  if (!caxlLatestCache) {
    try {
      const saved = JSON.parse(sessionStorage.getItem(CAXL_LATEST_CACHE_KEY) || "null");
      if (saved && Number.isFinite(saved.expires) && saved.expires > Date.now() && saved.expires <= Date.now() + CAXL_LATEST_TTL) {
        caxlLatestCache = { expires: saved.expires, items: validateCaxlLatestItems(saved.items) };
      }
    } catch (_) { /* Storage is optional. */ }
  }
  return caxlLatestCache && caxlLatestCache.expires > Date.now() ? caxlLatestCache : null;
}
async function fetchCaxlLatest() {
  const cached = getCaxlLatestCache();
  if (cached) return cached;
  if (caxlLatestRequest) return caxlLatestRequest;
  caxlLatestRequest = (async () => {
    const response = await fetch(`${API_BASE}/api/latest.php`, { credentials: "same-origin", cache: "no-store" });
    if (!response.ok) throw new Error("Latest HTTP " + response.status);
    const data = await response.json();
    if (!data || data.ok !== true || Number(data.site) !== 1) throw new Error("Latest failed");
    const items = validateCaxlLatestItems(data.items);
    if (!items.length) throw new Error("Empty latest list");
    caxlLatestCache = { expires: Date.now() + CAXL_LATEST_TTL, items };
    try { sessionStorage.setItem(CAXL_LATEST_CACHE_KEY, JSON.stringify(caxlLatestCache)); } catch (_) { }
    return caxlLatestCache;
  })();
  try { return await caxlLatestRequest; } finally { caxlLatestRequest = null; }
}
function ensureCaxlLatestStyles() {
  if (document.getElementById("caxlLatestStyles")) return;
  const style = document.createElement("style");
  style.id = "caxlLatestStyles";
  style.textContent = `
    .caxl-latest-post { margin: 18px 0; border: 1px solid #e4d2b5; border-radius: 12px; background: #fffaf0; overflow: hidden; }
    .caxl-latest-post h2 { margin: 0; padding: 14px 16px; color: #a51000; font-size: 18px; background: #f4e8d3; }
    .caxl-latest-post .caxl-latest-row { display:flex; align-items:center; gap:10px; justify-content:space-between; padding:12px 15px; color:#806044; text-decoration:none; border-bottom:1px solid #eadcc7; font-size:15px; line-height:1.65; }
    .caxl-latest-row > span:first-child { min-width:0; flex:1; overflow-wrap:anywhere; }
    .caxl-latest-row > span:last-child { flex-shrink:0; color:#a18a72; }
    .caxl-latest-more { display:block; width:100%; padding:12px; border:0; background:transparent; color:#a51000; font:inherit; font-size:14px; cursor:pointer; text-align:center; }
    .caxl-latest-note { padding:12px 15px; color:#826f5f; font-size:14px; text-align:center; }
  `;
  document.head.appendChild(style);
}
function showCaxlLatestItems(panel, cache, site, tid, home, expanded = false) {
  const items = cache.items.filter(item => !(Number(site) === 1 && String(item.tid) === String(tid)));
  const visible = expanded ? items : items.slice(0, 10);
  panel.innerHTML = visible.map(item => `<a class="caxl-latest-row${home ? " home-sub-row" : ""}" href="#/1/${item.tid}"><span>${escapeHtml(item.subject)}</span><span class="home-sub-arrow">›</span></a>`).join("") || '<div class="caxl-latest-note">暂无最新发布</div>';
  if (items.length > 10) {
    const more = document.createElement("button");
    more.type = "button";
    more.className = "caxl-latest-more";
    more.textContent = expanded ? "收起列表" : "查看更多（共" + items.length + "篇）";
    more.setAttribute("aria-expanded", String(expanded));
    more.addEventListener("click", () => {
      showCaxlLatestItems(panel, cache, site, tid, home, !expanded);
      if (expanded) panel.scrollIntoView({block:"start"});
    });
    panel.appendChild(more);
  }
  panel.dataset.latestExpires = String(cache.expires);
}
async function loadCaxlLatestPanel(panel, site = 0, tid = 0, home = false) {
  if (!panel || !panel.isConnected || panel.dataset.latestLoading === "1" || Number(panel.dataset.latestExpires || 0) > Date.now()) return;
  ensureCaxlLatestStyles();
  panel.dataset.latestLoading = "1";
  panel.innerHTML = '<div class="caxl-latest-note">正在读取最新发布…</div>';
  try {
    const cache = await fetchCaxlLatest();
    if (panel.isConnected) showCaxlLatestItems(panel, cache, site, tid, home);
  } catch (error) {
    if (panel.isConnected) {
      panel.innerHTML = '<div class="caxl-latest-note">最新发布暂时无法加载</div>';
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "caxl-latest-more";
      retry.textContent = "点击重试";
      retry.addEventListener("click", () => loadCaxlLatestPanel(panel, site, tid, home));
      panel.appendChild(retry);
    }
  } finally { delete panel.dataset.latestLoading; }
}

// 首页精选导航：固定 FID/TID；不依赖后台目录顺序。
const CAXL_HOME_GROUPS = [
  {
    "fid": 1,
    "name": "初学｜实用工具｜打印下载",
    "sections": [
      {
        "section": "初学入门",
        "items": [
          {
            "name": "初学-必看合集",
            "url": "#/1/25463"
          },
          {
            "name": "初学-推荐功课",
            "url": "#/1/f/262"
          },
          {
            "name": "近期大日子礼佛",
            "url": "#/1/56577"
          },
          {
            "name": "随缘请开示",
            "url": "#/1/56010"
          },
          {
            "name": "五大法宝｜放生｜（小）佛台｜上香",
            "url": "#/1/f/261"
          },
          {
            "name": "入门资料｜视听书",
            "url": "#/1/f/39"
          },
          {
            "name": "初学-必备专题",
            "url": "#/1/f/263"
          },
          {
            "name": "认识慈爱心灵",
            "url": "/fofa/bbs/forum.php?mod=viewthread&tid=56624"
          }
        ]
      },
      {
        "section": "实用工具",
        "items": [
          {
            "name": "电子计数器",
            "url": "#/1/56270"
          }
        ]
      },
      {
        "section": "打印下载",
        "items": [
          {
            "name": "佛台打印下载",
            "url": "https://aidu.blisslotus.cloud/yun/caxl/index.php?share/folder&user=1&sid=vxRdmKM6"
          },
          {
            "name": "经文、升文打印资料| 下载",
            "url": "https://au.blisslotus.cloud/yun/caxl/index.php?share/folder&user=1&sid=E3fD7G2w"
          },
          {
            "name": "经文卡片",
            "url": "https://98idu.blisslotus.cloud/yun/caxl/index.php?share/folder&user=1&sid=kHIM5zQ7"
          },
          {
            "name": "网盘下载",
            "url": "#/1/22846"
          }
        ]
      }
    ]
  },
  {
    "fid": -1,
    "name": "最新发布",
    "latest": true
  },
  {
    "fid": 50,
    "name": "每日自修｜最新发布",
    "direct": "#/1/f/50"
  },
  {
    "fid": 49,
    "name": "热门合集｜开示精选",
    "items": [
      {
        "name": "热门开示合集",
        "url": "#/1/f/263"
      },
      {
        "name": "周六联谊会",
        "url": "#/1/f/620"
      },
      {
        "name": "师父小妙言",
        "url": "#/1/f/621"
      },
      {
        "name": "灵验殊胜合集",
        "url": "#/1/f/168"
      },
      {
        "name": "治愈系短视频",
        "url": "#/1/f/171"
      },
      {
        "name": "三界玄学合集",
        "url": "#/1/f/169"
      },
      {
        "name": "日常百科合集",
        "url": "#/1/f/170"
      },
      {
        "name": "因果报应合集",
        "url": "#/1/f/166"
      },
      {
        "name": "情债难还合集",
        "url": "#/1/f/165"
      },
      {
        "name": "戒邪淫合集",
        "url": "#/1/f/162"
      },
      {
        "name": "戒杀业合集",
        "url": "#/1/f/163"
      },
      {
        "name": "修心合集",
        "url": "#/1/f/164"
      },
      {
        "name": "【尊师重道】开示合集",
        "url": "#/1/1390"
      },
      {
        "name": "【清修】你应知道的一切",
        "url": "#/1/1281"
      },
      {
        "name": "【7829心灵密码】合集",
        "url": "#/1/737"
      },
      {
        "name": "精彩节目录音精选｜可点选播放、搜索",
        "url": "#/1/52347"
      },
      {
        "name": "童子命知多少？",
        "url": "#/1/26376"
      }
    ]
  },
  {
    "fid": 36,
    "name": "白话佛法｜共修学习",
    "items": [
      {
        "name": "白话佛法｜为什么看",
        "url": "#/1/44905"
      },
      {
        "name": "白话佛法｜书籍精修共修课件",
        "url": "#/1/f/561"
      },
      {
        "name": "白话佛法｜深度专题共修课件",
        "url": "#/1/f/186"
      },
      {
        "name": "每日佛言佛语",
        "url": "#/1/f/359"
      },
      {
        "name": "白话佛法视频",
        "url": "#/1/f/157"
      },
      {
        "name": "广播讲座视频",
        "url": "#/1/f/179"
      },
      {
        "name": "广播讲座1-2册｜睡前一听",
        "url": "#/1/f/44"
      },
      {
        "name": "白话书籍1-12册｜美图笔记",
        "url": "#/1/f/58"
      },
      {
        "name": "笔记｜佛言佛语提取",
        "url": "#/1/f/189"
      },
      {
        "name": "有声书【白话FF】",
        "url": "/fofa/baihua/mp3/books/?tim=1788856471161"
      },
      {
        "name": "3万佛言佛语美图-可截屏或下载保存",
        "url": "#/1/f/61"
      },
      {
        "name": "博客白话佛法讲述于观音堂",
        "url": "#/1/f/60"
      },
      {
        "name": "弟子开示2册｜附图、音频",
        "url": "#/1/f/335"
      },
      {
        "name": "一周四次共修",
        "url": "/fofa/rm/gx.php"
      },
      {
        "name": "如何判断共修如理如法",
        "url": "/fofa/bbs/forum.php?mod=viewthread&tid=56619&fromuid=42"
      }
    ]
  },
  {
    "fid": 37,
    "name": "师父说故事｜历年法会",
    "items": [
      {
        "name": "师父说佛陀故事（全81个）",
        "url": "#/1/f/48"
      },
      {
        "name": "卢爷爷讲故事｜法会故事（2415）",
        "url": "#/1/f/152"
      },
      {
        "name": "历年法会｜音、文",
        "url": "#/1/f/312"
      }
    ]
  },
  {
    "fid": 89,
    "name": "灵验分享｜博客更新",
    "items": [
      {
        "name": "灵验分享",
        "url": "#/1/f/89"
      },
      {
        "name": "博客更新",
        "url": "#/1/f/41"
      }
    ]
  },
  {
    "fid": 431,
    "name": "各类专题大全",
    "legacyIndex": 4
  },
  {
    "fid": 55,
    "name": "天地游｜菩萨开示",
    "legacyIndex": 3
  },
  {
    "fid": 185,
    "name": "English英文资料",
    "legacyIndex": 5
  },
  {
    "fid": 118,
    "name": "APP防失联",
    "direct": "/fofa/rm/app.php"
  }
];

function renderCaxlHomeLink(item) {
  return `<a class="home-sub-row" href="${escapeHtml(normalizeLegacyDestination(item.url, 1, false))}"><span>${escapeHtml(item.name)}</span><span class="home-sub-arrow">›</span></a>`;
}
function renderCaxlFixedGroup(group) {
  if (group.sections) {
    return group.sections.map(section => `<div class="home-sub-section-title">${escapeHtml(section.section)}</div>${section.items.map(renderCaxlHomeLink).join("")}`).join("");
  }
  return (group.items || []).map(renderCaxlHomeLink).join("");
}
function renderCaxlHomeMenu(box) {
  box.innerHTML = CAXL_HOME_GROUPS.map(group => {
    if (group.direct) {
      return `<div class="home-category"><a class="home-category-head home-category-direct" href="${escapeHtml(group.direct)}"><span>${escapeHtml(group.name)}</span><span class="home-toggle-arrow">›</span></a></div>`;
    }
    const legacyIndex = Number.isInteger(group.legacyIndex) ? group.legacyIndex : -1;
    return `<div class="home-category"><button class="home-category-head" onclick="toggleHomeCategory(1, ${group.fid}, this, ${legacyIndex})"><span>${escapeHtml(group.name)}</span><span class="home-toggle-arrow">›</span></button><div id="home-sub-1-${group.fid}" class="home-sub-list"></div></div>`;
  }).join("");
  const dynamic = CAXL_HOME_GROUPS.filter(group => Number.isInteger(group.legacyIndex));
  scheduleHomeSubPreload(1, dynamic);
  const runTravel = () => prepareFlattenedHomeChildren(1, {fid:55}).catch(() => []);
  if ("requestIdleCallback" in window) window.requestIdleCallback(runTravel, {timeout:1200});
  else window.setTimeout(runTravel, 0);
  if (IS_RENDER) {
    setRenderHomeCache(1, box.innerHTML);
    setTimeout(scheduleRenderPostPrefetch, 500);
    setTimeout(scheduleRenderStaticPrefetch, 650);
  }
}

const RENDER_HOME_CACHE_VERSION = "v3";
const RENDER_HOME_CACHE_PREFIX = `caxl_render_home_${RENDER_HOME_CACHE_VERSION}_site_`;

function getRenderHomeCache(site) {
  if (!IS_RENDER) return "";
  try {
    return localStorage.getItem(RENDER_HOME_CACHE_PREFIX + site) || "";
  } catch (error) {
    return "";
  }
}

function setRenderHomeCache(site, html) {
  if (!IS_RENDER || !html) return;
  try {
    localStorage.setItem(RENDER_HOME_CACHE_PREFIX + site, html);
  } catch (error) {
    /* 缓存失败不影响首页正常加载 */
  }
}

function restoreRenderHomeCache() {
  if (!IS_RENDER) return;
  [1, 2, 3].forEach(site => {
    const box = document.getElementById(`home-site-${site}`);
    if (!box) return;
    const cached = getRenderHomeCache(site);
    if (cached) {
      box.innerHTML = cached;
    } else {
      box.innerHTML = "";
    }
  });
}

async function renderHome() { ensureHomeHierarchyStyles(); const app = document.getElementById("app"); const route = getRoute(); const q = route.params.get("q") || ""; const legacySite = Number(route.params.get("s") || 0); const mode = route.params.get("mode") === "full" ? "full" : "title"; let sites = (route.params.get("sites") || "") .split(",") .map(value => Number(value)) .filter(value => value >= 1 && value <= 6); if (!sites.length && legacySite >= 1 && legacySite <= 3) { sites = [legacySite]; } if (!sites.length) { sites = SEARCH_SOURCE_IDS.slice(); } if (q) { renderSearchHome(q, mode, sites); return; } app.innerHTML = ` <main class="page home-page"> <div class="page-share-row home-share-row"> <button type="button" class="share-page-btn" onclick="shareCurrentPage()"> \u8F6C\u53D1\u672C\u9875 </button> </div> <section class="home-search-wrap"> ${searchBox(0, "", false)} </section> <section class="static-section"> <div class="static-grid"> ${STATIC_LINKS.map(item => ` <a class="static-link" href="${escapeHtml(renderSafeLocalUrl(item.url))}"> <div class="static-title"> ${escapeHtml(item.title)} </div> </a> `).join("")} </div> </section> <div id="homeLibraries"> <section class="home-library"> <div class="home-library-title"> \u6148\u7231\u5FC3\u7075 </div> <div id="home-site-1" class="home-library-body"> <div class="home-small-loading">\u6B63\u5728\u8BFB\u53D6\u76EE\u5F55\u2026\u2026</div> </div> </section> <section class="home-library"> <div class="home-library-title"> \u767E\u79D1\u5168\u96C6 </div> <div id="home-site-2" class="home-library-body"> <div class="home-small-loading">\u6B63\u5728\u8BFB\u53D6\u76EE\u5F55\u2026\u2026</div> </div> </section> <section class="home-library"> <div class="home-library-title"> \u5FC3\u7075\u767E\u79D1 </div> <div id="home-site-3" class="home-library-body"> <div class="home-small-loading">\u6B63\u5728\u8BFB\u53D6\u76EE\u5F55\u2026\u2026</div> </div> </section> </div> </main> `; restoreRenderHomeCache(); if (IS_RENDER) setTimeout(scheduleRenderStaticPrefetch, 350); Promise.all([ loadHomeSite(1), loadHomeSite(2), loadHomeSite(3) ]); } const CAXL_DISPLAY_NAMES = [ "\u5165\u95E8\uFF5C\u535A\u5BA2\uFF5C\u5206\u4EAB\uFF5C\u6253\u5370\uFF5C\u5E94\u7528", "\u6BCF\u65E5\u81EA\u4FEE\uFF5C\u5F00\u793A\u7CBE\u9009\uFF5C\u5E08\u7236\u8BF4\u6545\u4E8B", "\u767D\u8BDD\u4F5B\u6CD5\uFF5C\u5171\u4FEE\u8BFE\u4EF6\uFF5C\u6CD5\u4F1A", "\u5929\u5730\u6E38\uFF5C\u83E9\u8428\u5F00\u793A", "\u5404\u7C7B\u4E13\u9898\u5927\u5168", "English\u82F1\u6587\u8D44\u6599", "APP\u9632\u5931\u8054" ]; let caxlRootViewPromise = null; function normalizeCaxlName(value) { return String(value || "") .replace(/[\s\u00B7\u30FB\u2014_\-\uFF5C|/&\uFF0B+\u3001\uFF0C,\uFF08\uFF09()\u3010\u3011\[\]]+/g, "") .trim(); } function filterCaxlRootChildren(children) { const hiddenHomeCategories = [ "\u5FC3\u7075\u767E\u79D1", "\u89C6\u9891\u70B9\u64AD", "\u97F3\u9891\u70B9\u64AD", "\u5404\u7C7B\u7545\u542C\u5408\u96C6", "\u89C6\u9891\u8D44\u6599", "\u6148\u7231\u5FC3\u7075\u5176\u4ED6\u5E73\u53F0" ]; return (Array.isArray(children) ? children : []) .filter(item => { const normalizedName = normalizeCaxlName(item && item.name); const isHiddenExact = hiddenHomeCategories.some(keyword => normalizedName.includes(normalizeCaxlName(keyword))); const isGroupQaPractice = normalizedName.includes("\u8FDB\u7FA4") || (normalizedName.includes("\u7B54\u7591") && normalizedName.includes("\u5171\u4FEE")); return !isHiddenExact && !isGroupQaPractice; }); } const CAXL_LEGACY_ROOT_FIDS = [1,37,36,55,431,185,118];
function renameCaxlRootChildren(children) { const list = Array.isArray(children) ? children : []; return CAXL_LEGACY_ROOT_FIDS.map((fid,index) => { const item = list.find(x => x && Number(x.fid) === fid); return item ? {...item, name:CAXL_DISPLAY_NAMES[index]} : null; }).filter(Boolean); } async function getCaxlRootView() { if (caxlRootViewPromise) { return caxlRootViewPromise; } caxlRootViewPromise = (async () => { const response = await fetch(`${API_BASE}/api/nav.php?s=1`); const data = await response.json(); if (!data.ok) { throw new Error("CAXL root failed"); } const children = renameCaxlRootChildren(data.children || []); const appItem = children.find(item => Number(item.fid) === 118); if (appItem) { try { const finalUrl = await resolveFinalHomeUrl(1, appItem); if (finalUrl) { appItem.homeFinalUrl = finalUrl; } } catch { } } return children; })(); try { return await caxlRootViewPromise; } catch (error) { caxlRootViewPromise = null; throw error; } } function makeCaxlFixedItem(name, url) { return { name, url, redirect: true, fid: 0, threads: 0 }; } function curateCaxlHomeChildren(homeIndex, rawChildren) { let children = Array.isArray(rawChildren) ? rawChildren.slice() : []; const fromFid = (list, fid, name) => { const item = list.find(x => x && Number(x.fid) === fid); return item ? { ...item, name } : null; }; if (homeIndex === 0) { const hiddenWords = [ "\u7ECF\u6587\u6559\u5FF5", "\u975E\u5FAE\u4FE1\u5B66\u4E60\u7FA4", "\u5728\u7EBF\u54A8\u8BE2\u5B66\u4E60\u7FA4" ]; const base = children.filter(item => { const name = normalizeCaxlName(item && item.name); return !hiddenWords.some(word => name.includes(normalizeCaxlName(word))); }); return [ fromFid(base, 260, "\u521D\u5B66-\u5FC5\u770B\u5408\u96C6"), fromFid(base, 261, "\u4E94\u5927\u6CD5\u5B9D\uFF5C\u653E\u751F\uFF5C\uFF08\u5C0F\uFF09\u4F5B\u53F0\uFF5C\u4E0A\u9999"), fromFid(base, 39, "\u5165\u95E8\u8D44\u6599\uFF5C\u89C6\u542C\u4E66"), fromFid(base, 263, "\u521D\u5B66-\u5FC5\u5907\u4E13\u9898"), makeCaxlFixedItem("\u521D\u5B66-\u63A8\u8350\u529F\u8BFE", "#/1/f/262"), fromFid(base, 89, "\u7075\u9A8C\u5206\u4EAB"), fromFid(base, 41, "\u535A\u5BA2\u66F4\u65B0"), makeCaxlFixedItem("\u968F\u7F18\u8BF7\u5F00\u793A", "#/1/56010"), makeCaxlFixedItem("\u8FD1\u671F\u5927\u65E5\u5B50\u793C\u4F5B", "#/1/56577"), makeCaxlFixedItem("\u7535\u5B50\u8BA1\u6570\u5668", "#/1/56270"), makeCaxlFixedItem("\u4F5B\u53F0\u6253\u5370\u4E0B\u8F7D", "https://aidu.blisslotus.cloud/yun/caxl/index.php?share/folder&user=1&sid=vxRdmKM6"), makeCaxlFixedItem("\u7ECF\u6587\u3001\u5347\u6587\u6253\u5370\u8D44\u6599| \u4E0B\u8F7D", "https://au.blisslotus.cloud/yun/caxl/index.php?share/folder&user=1&sid=E3fD7G2w"), makeCaxlFixedItem("\u7ECF\u6587\u5361\u7247", "https://98idu.blisslotus.cloud/yun/caxl/index.php?share/folder&user=1&sid=kHIM5zQ7"),
 ...[
   makeCaxlFixedItem("\u8BA4\u8BC6\u6148\u7231\u5FC3\u7075", "/fofa/bbs/forum.php?mod=viewthread&tid=56624"),
   makeCaxlFixedItem("\u4E00\u5468\u56DB\u6B21\u5171\u4FEE", "/fofa/rm/gx.php"),
   makeCaxlFixedItem("\u5982\u4F55\u5224\u65AD\u5171\u4FEE\u5982\u7406\u5982\u6CD5", "/fofa/bbs/forum.php?mod=viewthread&tid=56619&fromuid=42")
 ] ].filter(Boolean); } if (homeIndex === 1) { const hiddenWords = [ "\u8282\u76EE\u901F\u9012", "\u5FC3\u7075\u767E\u79D1", "\u6700\u5F3A\u641C\u7D22" ]; const base = children.filter(item => { const name = normalizeCaxlName(item && item.name); return !hiddenWords.some(word => name.includes(normalizeCaxlName(word))); }).slice(0, 5); const names = [ "\u6BCF\u65E5\u81EA\u4FEE\uFF5C\u6700\u65B0\u53D1\u5E03\uFF5C\u6700\u8FD1\u5927\u65E5\u5B50", "\u5F00\u793A\u7CBE\u9009\uFF5C\u8054\u8C0A\u4F1A\uFF5C\u5C0F\u5999\u8A00\uFF5C\u6CBB\u6108\u7CFB\uFF5C\u70ED\u95E8\u5408\u96C6", "\u5E08\u7236\u8BF4\u4F5B\u9640\u6545\u4E8B\uFF08\u516881\u4E2A\uFF09", "\u5362\u7237\u7237\u8BB2\u6545\u4E8B\uFF5C\u6CD5\u4F1A\u6545\u4E8B\uFF082415\uFF09", "\u7F51\u76D8\u4E0B\u8F7D" ]; return [50,49,48,152,187].map((fid,index) => fromFid(children,fid,names[index])).filter(Boolean); } if (homeIndex === 2) { return [ makeCaxlFixedItem("\u767D\u8BDD\u4F5B\u6CD5\uFF5C\u4E3A\u4EC0\u4E48\u770B", "#/1/44905"), fromFid(children, 561, "\u767D\u8BDD\u4F5B\u6CD5\uFF5C\u4E66\u7C4D\u7CBE\u4FEE"), fromFid(children, 186, "\u767D\u8BDD\u4F5B\u6CD5\uFF5C\u6DF1\u5EA6\u4E13\u9898"), fromFid(children, 359, "\u6BCF\u65E5\u4F5B\u8A00\u4F5B\u8BED"), fromFid(children, 157, "\u767D\u8BDD\u4F5B\u6CD5\u89C6\u9891"), fromFid(children, 179, "\u5E7F\u64AD\u8BB2\u5EA7\u89C6\u9891"), fromFid(children, 44, "\u5E7F\u64AD\u8BB2\u5EA71-2\u518C\uFF5C\u7761\u524D\u4E00\u542C"), fromFid(children, 58, "\u767D\u8BDD\u4E66\u7C4D1-12\u518C\uFF5C\u7F8E\u56FE\u7B14\u8BB0"), makeCaxlFixedItem("\u7B14\u8BB0|\u4F5B\u8A00\u4F5B\u8BED\u63D0\u53D6", "#/1/f/189"), makeCaxlFixedItem("\u6709\u58F0\u4E66\u3010\u767D\u8BDDFF\u3011", "/fofa/baihua/mp3/books/?tim=1788856471161"), makeCaxlFixedItem("3\u4E07\u4F5B\u8A00\u4F5B\u8BED\u7F8E\u56FE-\u53EF\u622A\u5C4F\u6216\u4E0B\u8F7D\u4FDD\u5B58", "#/1/f/61"), fromFid(children, 60, "\u535A\u5BA2\u767D\u8BDD\u4F5B\u6CD5\u8BB2\u8FF0\u4E8E\u89C2\u97F3\u5802"), fromFid(children, 335, "\u5F1F\u5B50\u5F00\u793A2\u518C\uFF5C\u9644\u56FE\u3001\u97F3\u9891"), makeCaxlFixedItem("\u5386\u5E74\u6CD5\u4F1A\uFF5C\u97F3\u3001\u6587", "#/1/f/312") ].filter(Boolean); } return children; } async function organizeCaxlTopDirectoryChildren(homeIndex, fid, rawChildren) { let children = Array.isArray(rawChildren) ? rawChildren.slice() : []; if (homeIndex >= 0 && homeIndex <= 2) { return curateCaxlHomeChildren(homeIndex, children); } if (homeIndex === 3) { try { const prepared = await prepareFlattenedHomeChildren(1, { fid }); return prepared.length ? prepared.slice() : children; } catch { return children; } } if (homeIndex === 4) { return children.filter(item => !normalizeCaxlName(item && item.name).includes(normalizeCaxlName("\u5FC3\u7075\u767E\u79D1"))); } return children; } async function loadHomeSite(site) {
  const box = document.getElementById(`home-site-${site}`);
  if (!box) return;
  if (site === 1) { renderCaxlHomeMenu(box); return; }
  try {
    const response = await fetch(`${API_BASE}/api/nav.php?s=${site}`);
    const data = await response.json();
    if (!data.ok) throw new Error("Navigation failed");
    let children = data.children || [];
    if (site === 2) children = children.slice(1);
    box.innerHTML = children.map((item, index) => ` <div class="home-category"> <button class="home-category-head" onclick="toggleHomeCategory(${site}, ${item.fid}, this, ${index})" > <span>${escapeHtml(item.name)}</span> <span class="home-toggle-arrow">\u203A</span> </button> <div id="home-sub-${site}-${item.fid}" class="home-sub-list" ></div> </div> `).join("");
    scheduleHomeSubPreload(site, children);
    if (IS_RENDER) { setRenderHomeCache(site, box.innerHTML); setTimeout(scheduleRenderPostPrefetch, 500); setTimeout(scheduleRenderStaticPrefetch, 650); }
  } catch (error) {
    console.error("HOME SITE ERROR:", site, error);
    box.innerHTML = ` <div class="home-small-loading"> \u76EE\u5F55\u52A0\u8F7D\u5931\u8D25 </div> `;
  }
}
async function toggleHomeCategory(site, fid, button, homeIndex = -1) { const panel = document.getElementById(`home-sub-${site}-${fid}`); if (!panel) return; if (panel.classList.contains("open")) { panel.classList.remove("open"); button.classList.remove("open"); return; } const anchorTop = button.getBoundingClientRect().top; const library = button.closest(".home-library"); if (library) { library .querySelectorAll(".home-sub-list.open") .forEach(other => { other.classList.remove("open"); }); library .querySelectorAll(".home-category-head.open") .forEach(other => { other.classList.remove("open"); }); } button.classList.add("open"); panel.classList.add("open"); requestAnimationFrame(() => { const currentTop = button.getBoundingClientRect().top; const delta = currentTop - anchorTop; if (Math.abs(delta) > 1) { window.scrollBy({ top: delta, left: 0, behavior: "auto" }); } }); if (Number(site) === 1 && Number(fid) === -1) { await loadCaxlLatestPanel(panel, 0, 0, true); return; } if (panel.dataset.loaded === "1") { return; }
  if (Number(site) === 1) {
    const group = CAXL_HOME_GROUPS.find(group => group.fid === Number(fid) && (group.items || group.sections));
    if (group) {
      panel.innerHTML = renderCaxlFixedGroup(group);
      panel.dataset.loaded = "1";
      if (IS_RENDER) setTimeout(scheduleRenderPostPrefetch, 250);
      return;
    }
  }
 if (!(Number(site) === 1 && homeIndex === 3)) { panel.innerHTML = ` <div class="home-sub-loading"> \u6B63\u5728\u8BFB\u53D6\u2026\u2026 </div> `; } try { const data = await fetchHomeSubData(site, fid); let subChildren = Array.isArray(data.children) ? data.children.slice() : []; if (Number(site) === 1) { const normalizeHomeName = value => String(value || "") .replace(/[\s\u00B7\u30FB\u2014_\-\uFF5C|/&\uFF0B+\u3001\uFF0C,\uFF08\uFF09()\u3010\u3011\[\]]+/g, "") .trim(); if (homeIndex >= 0 && homeIndex <= 2) { subChildren = curateCaxlHomeChildren(homeIndex, subChildren); } else if (homeIndex === 3) { const prepared = await prepareFlattenedHomeChildren(site, { fid }); if (prepared.length) { subChildren = prepared.slice(); } } else if (homeIndex === 4) { subChildren = subChildren.filter(item => { const name = normalizeHomeName(item && item.name); return !name.includes(normalizeHomeName("\u5FC3\u7075\u767E\u79D1")); }); } } if (subChildren.length) { panel.innerHTML = subChildren.map(item => ` <a class="home-sub-row" href="${escapeHtml(normalizeLegacyDestination(item.url, site, false))}" > <span>${escapeHtml(item.name)}</span> <span class="home-sub-arrow">\u203A</span> </a> `).join(""); } else { panel.innerHTML = ` <a class="home-sub-row" href="#/${site}/f/${fid}" > <span>\u8FDB\u5165\u6B64\u76EE\u5F55</span> <span class="home-sub-arrow">\u203A</span> </a> `; } panel.dataset.loaded = "1"; if (IS_RENDER) setTimeout(scheduleRenderPostPrefetch, 250); } catch (error) { console.error("HOME SUB ERROR:", site, fid, error); panel.innerHTML = ` <div class="home-sub-loading"> \u76EE\u5F55\u52A0\u8F7D\u5931\u8D25 </div> `; } } async function renderSite(site) { const app = document.getElementById("app"); app.innerHTML = loadingPage("\u6B63\u5728\u8BFB\u53D6\u76EE\u5F55\u2026\u2026"); try { const response = await fetch(`${API_BASE}/api/nav.php?s=${site}`); const data = await response.json(); if (!data.ok) { throw new Error("Navigation failed"); } if (site === 1) { await renderCaxlTop(data); } else { await renderEncyclopediaTop(site, data); } } catch (error) { console.error(error); app.innerHTML = errorPage("\u76EE\u5F55\u52A0\u8F7D\u5931\u8D25"); } } async function renderCaxlTop(data) {
  ensureHomeHierarchyStyles();
  const app = document.getElementById("app");
  app.innerHTML = ` <main class="page home-page"> ${topBar(1, "\u8D44\u6599\u96C6\u9996\u9875", "#/")} <section class="page-heading"><h1>\u6148\u7231\u5FC3\u7075</h1></section> <section class="home-library"><div id="home-site-1" class="home-library-body"></div></section> </main> `;
  const box = document.getElementById("home-site-1");
  if (box) renderCaxlHomeMenu(box);
}
async function renderEncyclopediaTop(site, rootData) { const app = document.getElementById("app"); const blocks = await Promise.all(rootData.children.map(async (parent) => { if (parent.redirect) { return { parent, children: [] }; } try { const response = await fetch(`${API_BASE}/api/nav.php?s=${site}&fid=${parent.fid}`); const childData = await response.json(); return { parent, children: childData.ok ? childData.children : [] }; } catch { return { parent, children: [] }; } })); app.innerHTML = ` <main class="page"> ${topBar(site, "\u8D44\u6599\u96C6\u9996\u9875", "#/")} <section class="page-heading"> <h1>${escapeHtml(SITE_NAMES[site])}</h1> <p>\u603B\u76EE\u5F55</p> </section> <section class="overview-list"> ${blocks.map(block => { const parent = block.parent; if (parent.redirect) { return ` <a class="overview-direct" href="${escapeHtml(normalizeLegacyDestination(parent.url, site, false))}"> <span> ${escapeHtml(parent.name)} </span> <span>\u203A</span> </a> `; } return ` <div class="overview-block"> <a class="overview-heading" href="${escapeHtml(normalizeLegacyDestination(parent.url, site, false))}"> <span> ${escapeHtml(parent.name)} </span> <span>\u203A</span> </a> ${block.children.length ? ` <div class="overview-children"> ${block.children.map(child => ` <a class="overview-child" href="${escapeHtml(normalizeLegacyDestination(child.url, site, false))}"> <span> ${escapeHtml(child.name)} </span> <span>\u203A</span> </a> `).join("")} </div> ` : ""} </div> `; }).join("")} </section> </main> `; } async function renderDirectory(site, fid) { const app = document.getElementById("app"); app.innerHTML = loadingPage("\u6B63\u5728\u8BFB\u53D6\u8D44\u6599\u2026\u2026"); try { const response = await fetch(`${API_BASE}/api/nav.php?s=${site}&fid=${fid}`); const data = await response.json(); if (!data.ok) { throw new Error("Directory failed"); } const parentUrl = data.parent_fid > 0 ? `#/${site}/f/${data.parent_fid}` : `#/${site}`; let viewChildren = Array.isArray(data.children) ? data.children : []; let viewCurrentName = data.current ? data.current.name : data.site_name; if (Number(site) === 1) { try { const rootChildren = await getCaxlRootView(); const rootItem = rootChildren.find(item => Number(item && item.fid) === Number(fid)); const homeIndex = CAXL_LEGACY_ROOT_FIDS.indexOf(Number(fid)); if (rootItem && homeIndex >= 0) { viewCurrentName = rootItem.name; viewChildren = await organizeCaxlTopDirectoryChildren(homeIndex, fid, viewChildren); } } catch { } } app.innerHTML = ` <main class="page"> ${topBar(site, "\u8FD4\u56DE\u4E0A\u4E00\u7EA7", parentUrl)} <section class="page-heading"> <h1> ${escapeHtml(viewCurrentName)} </h1> ${data.current && Number(data.current.threads) > 0 ? ` <p> ${escapeHtml(data.current.threads)} \u4E2A\u4E3B\u9898 </p> ` : ""} </section> ${viewChildren.length ? ` <section class="directory-section"> <div class="section-heading"> \u76EE\u5F55 </div> <div class="directory-list"> ${viewChildren.map(item => ` <a class="directory-row" href="${escapeHtml(normalizeLegacyDestination(item.url, site, false))}"> <div class="directory-main"> <div class="directory-name"> ${escapeHtml(item.name)} </div> ${!item.redirect && Number(item.threads) > 0 ? ` <div class="directory-meta"> ${escapeHtml(item.threads)} \u4E2A\u4E3B\u9898 </div> ` : ""} </div> <span class="directory-arrow"> \u203A </span> </a> `).join("")} </div> </section> ` : ""} ${data.threads.length ? ` <section class="thread-section"> <div class="section-heading"> \u4E3B\u9898 </div> <div class="thread-list"> ${data.threads.map(thread => ` <a class="thread-row" href="#/${site}/${thread.tid}"> <div class="thread-main"> <div class="thread-title"> ${escapeHtml(thread.subject)} </div> <div class="thread-meta"> ${escapeHtml(thread.author)} ${thread.dateline ? ` \u00B7 ${formatDate(thread.dateline)}` : ""} ${thread.views ? ` \u00B7 \u6D4F\u89C8 ${escapeHtml(thread.views)}` : ""} </div> </div> <span class="thread-arrow"> \u203A </span> </a> `).join("")} </div> </section> ` : ""} ${!viewChildren.length && !data.threads.length ? ` <div class="empty-card"> \u8FD9\u91CC\u6682\u65F6\u6CA1\u6709\u8D44\u6599 </div> ` : ""} </main> `; } catch (error) { console.error(error); app.innerHTML = errorPage("\u76EE\u5F55\u52A0\u8F7D\u5931\u8D25"); } } function isDirectMediaUrl(value) { const url = String(value || "").trim(); return /\.(mp3|m4a|aac|wav|ogg|oga|mp4|m4v|webm)(?:[?#]|$)/i .test(url); } function findLegacyPlaylistList(root) { if (!root) return null; const lists = Array.from(root.querySelectorAll("ul, ol")); const candidates = lists .map(list => { const mediaLinks = Array.from(list.querySelectorAll("a[href]")).filter(link => isDirectMediaUrl(link.getAttribute("href"))); return { list, mediaLinks }; }) .filter(item => item.mediaLinks.length >= 2) .sort((a, b) => b.mediaLinks.length - a.mediaLinks.length); return candidates.length ? candidates[0] : null; } function hideBrokenLegacyPlayerControls(root, playlistList) { if (!root) return; const playLink = Array.from(root.querySelectorAll("a, button")).find(el => /play\s*\/\s*pause/i.test((el.textContent || "").trim())); if (!playLink) return; let node = playLink; for (let i = 0; i < 7; i += 1) { const parent = node.parentElement; if (!parent || parent === root || (playlistList && parent.contains(playlistList))) { break; } const text = (parent.textContent || "") .replace(/\s+/g, " ") .trim() .toLowerCase(); if (text.includes("play / pause") && text.includes("volume") && text.includes("menu") && text.length < 600) { parent.classList.add("legacy-player-controls-hidden"); return; } node = parent; } playLink.classList.add("legacy-player-controls-hidden"); } function formatNativeAudioTime(value) { const seconds = Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : 0; const mins = Math.floor(seconds / 60); const secs = Math.floor(seconds % 60); return (String(mins) + ":" + String(secs).padStart(2, "0")); } function initNativeLegacyPlaylist(root) { if (!root) return false; if (root.querySelector(".native-audio-playlist")) { return true; } const found = findLegacyPlaylistList(root); if (!found) return false; const { list, mediaLinks } = found; hideBrokenLegacyPlayerControls(root, list); const items = mediaLinks.map((link, index) => ({ index, url: link.getAttribute("href") || "", title: (link.textContent || "") .replace(/\s+/g, " ") .trim() || `\u7B2C ${index + 1} \u9879` })); if (!items.length) return false; list.classList.add("native-audio-original-list-hidden"); const wrapper = document.createElement("section"); wrapper.className = "native-audio-playlist"; wrapper.innerHTML = ` <div class="native-audio-bar"> <button type="button" class="native-audio-main-play" aria-label="\u64AD\u653E\u6216\u6682\u505C" > \u25B6 </button> <div class="native-audio-center"> <div class="native-audio-current-title"></div> <div class="native-audio-progress-row"> <span class="native-audio-current-time">0:00</span> <input class="native-audio-progress" type="range" min="0" max="100" value="0" step="0.1" aria-label="\u64AD\u653E\u8FDB\u5EA6" > <span class="native-audio-duration">0:00</span> </div> </div> <button type="button" class="native-audio-next" aria-label="\u4E0B\u4E00\u9996" > \u25B6| </button> <button type="button" class="native-audio-menu" aria-label="\u64AD\u653E\u5217\u8868" > \u2630 </button> </div> <audio class="native-audio-element" preload="metadata" ></audio> <div class="native-audio-list"></div> `; list.parentNode.insertBefore(wrapper, list); const audio = wrapper.querySelector(".native-audio-element"); const playBtn = wrapper.querySelector(".native-audio-main-play"); const nextBtn = wrapper.querySelector(".native-audio-next"); const menuBtn = wrapper.querySelector(".native-audio-menu"); const titleEl = wrapper.querySelector(".native-audio-current-title"); const currentTimeEl = wrapper.querySelector(".native-audio-current-time"); const durationEl = wrapper.querySelector(".native-audio-duration"); const progress = wrapper.querySelector(".native-audio-progress"); const listBox = wrapper.querySelector(".native-audio-list"); let currentIndex = 0; items.forEach(item => { const row = document.createElement("div"); row.className = "native-audio-row"; row.dataset.index = String(item.index); row.innerHTML = ` <span class="native-audio-row-lotus" aria-hidden="true" ></span> <button type="button" class="native-audio-row-title" > ${escapeHtml(item.title)} </button> <span class="native-audio-row-controls"> <button type="button" class="native-audio-row-play" aria-label="\u64AD\u653E" > \u25B6 </button> <a class="native-audio-row-download" href="${escapeHtml(renderSafeLocalUrl(item.url))}" download aria-label="\u4E0B\u8F7D" > \u21E9 </a> </span> `; listBox.appendChild(row); }); const getRows = () => Array.from(listBox.querySelectorAll(".native-audio-row")); const updateIcons = () => { getRows().forEach((row, index) => { row.classList.toggle("active", index === currentIndex); const btn = row.querySelector(".native-audio-row-play"); if (btn) { btn.textContent = (index === currentIndex && audio && !audio.paused) ? "\u275A\u275A" : "\u25B6"; } }); if (playBtn) { playBtn.textContent = audio && !audio.paused ? "\u275A\u275A" : "\u25B6"; } }; const selectItem = (index, shouldPlay = false) => { if (!audio || !items.length) return; if (index < 0) { index = items.length - 1; } if (index >= items.length) { index = 0; } currentIndex = index; const item = items[currentIndex]; if (titleEl) { titleEl.textContent = item.title; } if (audio.getAttribute("src") !== item.url) { audio.src = item.url; audio.load(); } if (shouldPlay) { audio.play().catch(() => { }); } updateIcons(); }; getRows().forEach((row, index) => { row .querySelector(".native-audio-row-title") ?.addEventListener("click", () => { selectItem(index, true); }); row .querySelector(".native-audio-row-play") ?.addEventListener("click", () => { if (index === currentIndex && audio && !audio.paused) { audio.pause(); } else { selectItem(index, true); } }); }); playBtn?.addEventListener("click", () => { if (!audio) return; if (!audio.src) { selectItem(currentIndex, true); return; } if (audio.paused) { audio.play().catch(() => { }); } else { audio.pause(); } }); nextBtn?.addEventListener("click", () => { selectItem(currentIndex + 1, true); }); menuBtn?.addEventListener("click", () => { listBox.scrollIntoView({ behavior: "smooth", block: "start" }); }); progress?.addEventListener("input", () => { if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) { return; } audio.currentTime = (Number(progress.value) / 100) * audio.duration; }); audio?.addEventListener("loadedmetadata", () => { if (durationEl) { durationEl.textContent = formatNativeAudioTime(audio.duration); } }); audio?.addEventListener("timeupdate", () => { if (currentTimeEl) { currentTimeEl.textContent = formatNativeAudioTime(audio.currentTime); } if (progress && Number.isFinite(audio.duration) && audio.duration > 0) { progress.value = String((audio.currentTime / audio.duration) * 100); } }); audio?.addEventListener("play", updateIcons); audio?.addEventListener("pause", updateIcons); audio?.addEventListener("ended", () => { selectItem(currentIndex + 1, true); }); selectItem(0, false); return true; } function restoreDailyStudyInteractivity(root, rawMessage, subject = "") { if (!root) return; const title = String(subject || ""); const raw = String(rawMessage || ""); const looksLikeDailyStudy = /\u6BCF\u65E5\u81EA\u4FEE|\u81EA\u4FEE\+\u7559\u8A00\u677F|\u4ECA\u65E5\u81EA\u4FEE\u5185\u5BB9|\u7248\u5757\u5206\u5E03/.test(title + " " + raw); if (!looksLikeDailyStudy) return; const template = document.createElement("template"); template.innerHTML = raw; const scripts = Array.from(template.content.querySelectorAll("script")); scripts.forEach((node, index) => { if (node.getAttribute("src")) { return; } let code = String(node.textContent || "").trim(); if (!code) return; const lower = code.toLowerCase(); const blocked = [ "dify", "my-chat", "chatwrapper", "playlist", "play / pause", "playpause", "volume", ".mp3", ".mp4", "audio.", "new audio", "install.js", "alert.js", "end.html", "document.write", "window.location", "location.href" ].some(word => lower.includes(word)); if (blocked) return; const looksLikeUiScript = [ "getelementbyid", "queryselector", "addeventlistener", "classlist", "style.display", "scrollintoview", "scrollto", "toggle", "hidden", "panel", "section", "content" ].some(word => lower.includes(word)); if (!looksLikeUiScript) return; const runScript = source => { const script = document.createElement("script"); script.type = "text/javascript"; script.dataset.dailyStudyUi = String(index); script.textContent = source; document.body.appendChild(script); script.remove(); }; try { runScript(code); } catch (error) { try { code = code .replace(/\bconst\b/g, "var") .replace(/\blet\b/g, "var"); runScript(code); } catch (fallbackError) { console.warn("DAILY STUDY UI SCRIPT SKIPPED:", fallbackError); } } }); } async function restoreSpecialCalendarScripts(rawMessage, tid) { if (Number(tid) !== 56577) { return; } const template = document.createElement("template"); template.innerHTML = String(rawMessage || ""); const scripts = Array.from(template.content.querySelectorAll("script")); for (const node of scripts) { const src = String(node.getAttribute("src") || "").trim(); const code = String(node.textContent || ""); const checkText = `${src}\n${code}`.toLowerCase(); if (checkText.includes("dify") || checkText.includes("my-chat") || checkText.includes("install.js") || checkText.includes("alert.js") || checkText.includes("end.html") || checkText.includes("play / pause") || checkText.includes("playlist")) { continue; } await new Promise(resolve => { const script = document.createElement("script"); if (src) { script.src = src; script.async = false; script.onload = () => { script.remove(); resolve(); }; script.onerror = () => { console.warn("CALENDAR SCRIPT LOAD FAILED:", src); script.remove(); resolve(); }; document.body.appendChild(script); return; } try { script.textContent = code; document.body.appendChild(script); } catch (error) { console.warn("CALENDAR SCRIPT FAILED:", error); } finally { script.remove(); resolve(); } }); } } function getViewStatsUid() {
  const key = "caxl_view_uid";
  try {
    let uid = localStorage.getItem(key);
    if (uid && /^[a-zA-Z0-9_-]{8,80}$/.test(uid)) return uid;
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      uid = window.crypto.randomUUID().replace(/-/g, "");
    } else {
      uid = "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 14);
    }
    localStorage.setItem(key, uid);
    return uid;
  } catch (error) {
    return "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 14);
  }
}

async function recordPostView(site, tid) {
  const cleanSite = String(site || "").trim();
  const cleanTid = String(tid || "").trim();
  if (!/^[123]$/.test(cleanSite) || !/^\d+$/.test(cleanTid)) return null;
  try {
    const uid = getViewStatsUid();
    const url = `${API_BASE}/api/view.php?type=thread&site=${encodeURIComponent(cleanSite)}&tid=${encodeURIComponent(cleanTid)}&uid=${encodeURIComponent(uid)}`;
    const response = await fetch(url, {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      keepalive: true
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data && data.ok === true ? data : null;
  } catch (error) {
    /* 统计失败不影响帖子正文和现有功能 */
    return null;
  }
}

async function renderPost(site, tid) { const app = document.getElementById("app"); if (Number(site) === 1 && Number(tid) === 53985) { location.href = renderSafeLocalUrl("/fofa/bbs/forum.php?mod=viewthread&tid=53985&extra=page%3D1"); return; } app.innerHTML = loadingPage("\u6B63\u5728\u52A0\u8F7D\u6587\u7AE0\u2026\u2026"); try {
  const postCacheKey = `${site}:${tid}`;
  let data = IS_RENDER ? renderPostDataCache.get(postCacheKey) : null;

  if (!data) {
    const response = await fetch(`${API_BASE}/api/post.php?s=${site}&tid=${tid}`);
    data = await response.json();
    if (IS_RENDER && data && data.ok) {
      renderPostDataCache.set(postCacheKey, data);
    }
  }

  if (!data.ok || !data.thread || !data.post) { throw new Error("Post not found"); } const thread = data.thread; const originalViews = Number(thread.views) || 0; const combinedViews = originalViews; const post = data.post; const prev = data.prev; const next = data.next; const date = formatDate(thread.dateline); app.innerHTML = ` <main class="page"> ${topBar(site, "\u8FD4\u56DE\u4E0A\u4E00\u7EA7", `#/${site}/f/${thread.fid}`, false)} <section class="post-heading"> <div class="post-heading-main"> <h1 class="post-title"> ${escapeHtml(thread.subject)} </h1> <div class="post-meta"> ${escapeHtml(SITE_NAMES[site])} \u00B7 ${escapeHtml(thread.author)} ${date ? ` \u00B7 ${date}` : ""} ${combinedViews > 0 ? ` \u00B7 \u6D4F\u89C8 ${escapeHtml(combinedViews)}` : ""} </div> </div> <button class="copy-btn share-page-btn post-share-btn" onclick="shareCurrentPage()"> \u8F6C\u53D1\u672C\u9875 </button> </section> <article class="post-card"> <div id="post-content" class="content"> </div> </article> ${prev || next ? ` <nav class="post-nav"> ${prev ? ` <div class="post-nav-row"> <span class="post-nav-label"> \u2190 \u4E0A\u4E00\u7BC7\uFF1A </span> <a href="#/${site}/${prev.tid}" class="post-nav-link"> ${escapeHtml(prev.subject)} </a> </div> ` : ""} ${next ? ` <div class="post-nav-row"> <span class="post-nav-label"> \u4E0B\u4E00\u7BC7\uFF1A </span> <a href="#/${site}/${next.tid}" class="post-nav-link"> ${escapeHtml(next.subject)} \u2192 </a> </div> ` : ""} </nav> ` : ""} <section class="caxl-latest-post"><h2>最新发布</h2><div id="caxl-latest-post-list"></div></section> </main> `; loadCaxlLatestPanel(document.getElementById("caxl-latest-post-list"), site, tid).catch(() => {}); const content = document.getElementById("post-content"); if (content) { content.innerHTML = cleanPostMessage(post.message, { site, tid }); initEmbeddedFrames(site); initNativeLegacyPlaylist(content); restoreDailyStudyInteractivity(content, post.message, thread.subject); await restoreSpecialCalendarScripts(post.message, tid); }
recordPostView(site, tid).then(viewStats => {
  const addedViews = viewStats && Number.isFinite(Number(viewStats.new_views)) ? Number(viewStats.new_views) : 0;
  if (!addedViews) return;
  const meta = document.querySelector(".post-meta");
  if (!meta) return;
  const current = originalViews + addedViews;
  meta.innerHTML = meta.innerHTML.replace(/浏览\s*\d+/, `浏览 ${current}`);
}).catch(() => {}); } catch (error) { console.error("POST ERROR:", error); app.innerHTML = ` <main class="page"> <div class="error-card"> \u6587\u7AE0\u52A0\u8F7D\u5931\u8D25 </div> </main> `; } } function topBar(site, backText, backUrl, showShare = true) { return ` <section class="top-bar"> <div class="top-nav"> <button class="top-btn" onclick="location.hash='/'"> \u9996\u9875 </button> <button class="top-btn" onclick="goTo('${escapeHtml(backUrl)}')"> \u2190 ${escapeHtml(backText)} </button> ${showShare ? ` <button type="button" class="top-btn share-page-btn" onclick="shareCurrentPage()"> \u8F6C\u53D1\u672C\u9875 </button> ` : ""} </div> ${searchBox(site, "", true)} </section> `; } const SEARCH_PER_PAGE = 30; let searchState = { q: "", mode: "title", sites: SEARCH_SOURCE_IDS.slice(), page: 1, hasMore: false, shown: 0, total: null }; function renderSearchHome(q, mode = "title", sites = SEARCH_SOURCE_IDS.slice()) { ensureSearchStyles(); const app = document.getElementById("app"); const selected = new Set(sites .map(Number) .filter(site => site >= 1 && site <= 6)); if (!selected.size) { SEARCH_SOURCE_IDS.forEach(site => { selected.add(site); }); } searchState = { q, mode: mode === "full" ? "full" : "title", sites: Array.from(selected), page: 1, hasMore: false, shown: 0, total: null }; app.innerHTML = ` <main class="page"> <div class="search-page-wrap"> <div class="search-back-row"> <a href="#/" class="search-back-link"> \u2190 \u8FD4\u56DE\u9996\u9875 </a> <button type="button" class="share-page-btn" onclick="shareCurrentPage()"> \u8F6C\u53D1\u672C\u9875 </button> </div> <section class="search-hero"> <h1 class="search-hero-title"> \u641C\u7D22\u8D44\u6599 </h1> <p class="search-hero-subtitle"> \u9ED8\u8BA4\u6309\u6807\u9898\u7CBE\u51C6\u67E5\u627E\uFF1B\u627E\u4E0D\u5230\u65F6\u518D\u4F7F\u7528\u201C\u5168\u6587\u201D\uFF0C\u4F1A\u540C\u65F6\u68C0\u7D22\u6807\u9898\u548C\u6B63\u6587\u3002 </p> <section class="home-search-wrap"> ${searchBox(0, q, false)} </section> <div class="search-scope-card"> <div class="search-scope-head"> <div class="search-scope-title"> \u641C\u7D22\u8303\u56F4 </div> <div class="search-mode-note"> ${searchState.mode === "full" ? "\u5F53\u524D\uFF1A\u5168\u6587\u641C\u7D22 \u00B7 \u6807\u9898 + \u6B63\u6587" : "\u5F53\u524D\uFF1A\u6807\u9898\u641C\u7D22"} </div> </div> <div class="search-source-pills"> <button id="searchSourceAll" type="button" class="search-source-pill all ${selected.size === SEARCH_SOURCE_IDS.length ? "active" : ""}" onclick="toggleAllSearchSources()"> \u5168\u90E8 </button> ${SEARCH_SOURCE_IDS.map(site => ` <button type="button" class="search-source-pill ${selected.has(site) ? "active" : ""}" data-site="${site}" onclick="toggleSearchSource(${site})"> ${escapeHtml(SEARCH_SOURCE_NAMES[site])} </button> `).join("")} </div> <div id="searchSelectionTip" class="search-selection-tip"> \u8BF7\u81F3\u5C11\u9009\u62E9\u4E00\u4E2A\u641C\u7D22\u8303\u56F4 </div> </div> </section> <div id="searchResults" class="search-result-shell"> <div class="loading-card"> \u6B63\u5728\u641C\u7D22\u2026\u2026 </div> </div> </div> </main> `; loadSearchResults(q, searchState.mode, searchState.sites, 1, false); } function getSearchResultHref(item) { if (item.kind === "static" && item.url) { return normalizeLegacyDestination(String(item.url), Number(item.site || item.source) || 0, false); } const site = Number(item.site || item.source); const tid = Number(item.tid); if (site >= 1 && site <= 3 && tid > 0) { return `#/${site}/${tid}`; } return "#/"; } function renderSearchItems(results) { return results.map(item => { const sourceId = Number(item.source || item.site); const sourceName = SEARCH_SOURCE_NAMES[sourceId] || item.source_name || ""; const metaParts = []; if (item.author) { metaParts.push(escapeHtml(item.author)); } if (item.kind === "forum" && item.dateline) { metaParts.push(formatDate(item.dateline)); } if (item.kind === "static" && item.path_label) { metaParts.push(escapeHtml(item.path_label)); } return ` <a class="search-result" href="${escapeHtml(getSearchResultHref(item))}"> <div class="search-source"> ${escapeHtml(sourceName)} </div> <div class="search-title"> ${highlightSearchText(item.subject, searchState.q)} </div> ${item.snippet ? ` <div class="search-snippet"> ${highlightSearchText(item.snippet, searchState.q)} </div> ` : ""} ${metaParts.length ? ` <div class="search-meta"> ${metaParts.join(" \u00B7 ")} </div> ` : ""} </a> `; }).join(""); } async function fetchUnifiedSearch(q, sites, mode, page) { const url = `${API_BASE}/api/search.php?q=${encodeURIComponent(q)}` + `&mode=${encodeURIComponent(mode)}` + `&sites=${encodeURIComponent(sites.join(","))}` + `&page=${encodeURIComponent(page)}` + `&per_page=${SEARCH_PER_PAGE}`; const response = await fetch(url, { credentials: "same-origin", cache: "no-store" }); const contentType = response.headers.get("content-type") || ""; if (!response.ok || !contentType.toLowerCase() .includes("application/json")) { throw new Error("Search API did not return JSON"); } const data = await response.json(); if (!data || data.ok !== true) { throw new Error(data && data.error ? data.error : "Search API returned an error"); } return data; } async function loadSearchResults(q, mode, sites, page = 1, append = false) { const box = document.getElementById("searchResults"); if (!box) return; const cleanSites = Array.from(new Set(sites .map(Number) .filter(site => site >= 1 && site <= 6))); if (!cleanSites.length) { box.innerHTML = ` <div class="search-empty-pretty"> <strong>\u8BF7\u9009\u62E9\u641C\u7D22\u8303\u56F4</strong> <span>\u81F3\u5C11\u9009\u62E9\u4E00\u4E2A\u8D44\u6599\u5E93\u540E\u518D\u641C\u7D22\u3002</span> </div> `; return; } if (!append) { box.innerHTML = ` <div class="loading-card"> \u6B63\u5728\u641C\u7D22\u2026\u2026 </div> `; } try { const data = await fetchUnifiedSearch(q, cleanSites, mode, page); const results = Array.isArray(data.results) ? data.results : []; if (!append && !results.length) { box.innerHTML = ` <div class="search-empty-pretty"> <strong>\u6CA1\u6709\u627E\u5230\u76F8\u5173\u5185\u5BB9</strong> <span> \u53EF\u4EE5\u7F29\u77ED\u5173\u952E\u8BCD\uFF0C\u6216\u70B9\u51FB\u201C\u5168\u6587\u201D\u6269\u5927\u5230\u6B63\u6587\u4E2D\u67E5\u627E\u3002 </span> </div> `; return; } searchState.q = q; searchState.mode = mode; searchState.sites = cleanSites; searchState.page = page; searchState.hasMore = Boolean(data.has_more); const rawTotal = data.total; searchState.total = rawTotal !== null && rawTotal !== undefined && rawTotal !== "" && Number.isFinite(Number(rawTotal)) ? Number(rawTotal) : null; if (append) { searchState.shown += results.length; const list = document.getElementById("searchResultList"); if (list) { list.insertAdjacentHTML("beforeend", renderSearchItems(results)); } const count = document.getElementById("searchResultCount"); if (count) { count.textContent = searchState.total !== null ? `\u5171 ${searchState.total} \u6761 \u00B7 \u5F53\u524D\u663E\u793A ${searchState.shown} \u6761` : `\u5F53\u524D\u663E\u793A ${searchState.shown} \u6761`; } } else { searchState.shown = results.length; const failedSources = Array.isArray(data.failed_sources) ? data.failed_sources : []; box.innerHTML = ` <div class="search-count-bar"> <span id="searchResultCount"> ${searchState.total !== null ? `\u5171 ${searchState.total} \u6761 \u00B7 \u5F53\u524D\u663E\u793A ${searchState.shown} \u6761` : `\u5F53\u524D\u663E\u793A ${searchState.shown} \u6761`} </span> <span> ${mode === "full" ? "\u5168\u6587\u641C\u7D22" : "\u6807\u9898\u641C\u7D22"} ${failedSources.length ? ` \u00B7 ${failedSources.length} \u4E2A\u6765\u6E90\u6682\u65F6\u672A\u54CD\u5E94` : ""} </span> </div> <section id="searchResultList" class="search-results"> ${renderSearchItems(results)} </section> <div id="searchMoreWrap" style=" margin-top:18px; text-align:center; "> </div> `; } renderSearchMoreButton(); } catch (error) { console.error("SEARCH ERROR:", error); if (!append) { box.innerHTML = ` <div class="search-error-pretty"> <strong>\u641C\u7D22\u6682\u65F6\u6CA1\u6709\u6210\u529F</strong> <span> \u641C\u7D22\u63A5\u53E3\u6CA1\u6709\u8FD4\u56DE\u6709\u6548\u7ED3\u679C\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002 </span> </div> `; } } } function renderSearchMoreButton() { const wrap = document.getElementById("searchMoreWrap"); if (!wrap) return; if (!searchState.hasMore) { wrap.innerHTML = ""; return; } wrap.innerHTML = ` <button type="button" class="search-more-btn" onclick="loadMoreSearchResults(this)"> \u52A0\u8F7D\u66F4\u591A </button> `; } async function loadMoreSearchResults(button) { if (!searchState.hasMore) return; if (button) { button.disabled = true; button.textContent = "\u6B63\u5728\u52A0\u8F7D\u2026\u2026"; } await loadSearchResults(searchState.q, searchState.mode, searchState.sites, searchState.page + 1, true); if (button && button.isConnected) { button.disabled = false; button.textContent = "\u52A0\u8F7D\u66F4\u591A"; } } function isSearchResultPage() { return Boolean(document.querySelector(".search-page-wrap")); } function getCurrentShareTitle() { if (isSearchResultPage() && searchState && String(searchState.q || "").trim()) { const q = String(searchState.q) .trim(); return `\u5408\u96C6\uFF5C${q}\u7684\u641C\u7D22\u7ED3\u679C`; } const selectors = [ ".post-title", ".page-heading h1", ".search-heading h1", "main h1" ]; for (const selector of selectors) { const el = document.querySelector(selector); const text = el && String(el.textContent || "") .replace(/\s+/g, " ") .trim(); if (text) { return text; } } const docTitle = String(document.title || "") .replace(/\s+/g, " ") .trim(); if (docTitle) { return docTitle; } return "\u6148\u7231\u5FC3\u7075"; } function getCurrentShareUrl() { if (isSearchResultPage() && searchState && String(searchState.q || "").trim()) { if (IS_RENDER) { const url = new URL(location.origin + "/"); url.hash = `/?q=${encodeURIComponent(String(searchState.q))}&mode=${searchState.mode === "full" ? "full" : "title"}&sites=${encodeURIComponent((Array.isArray(searchState.sites) && searchState.sites.length ? searchState.sites : SEARCH_SOURCE_IDS).join(","))}`; return url.toString(); } const path = String(location.pathname || "") .includes("search-gate.php") ? location.pathname : "/search-gate.php"; const url = new URL(path, location.origin); url.searchParams.set("q", String(searchState.q)); url.searchParams.set("mode", searchState.mode === "full" ? "full" : "title"); const sites = Array.isArray(searchState.sites) && searchState.sites.length ? searchState.sites : SEARCH_SOURCE_IDS; url.searchParams.set("sites", sites.join(",")); return url.toString(); } return location.href; } async function shareCurrentPage() { const url = getCurrentShareUrl(); const title = getCurrentShareTitle(); const cleanTitle = String(title || "") .replace(/^\uD83C\uDF3F\s*/u, "") .trim(); const shareText = `\uD83C\uDF3F ${cleanTitle}\n${url}`; try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(shareText); } else { throw new Error("clipboard unavailable"); } showShareToast(); } catch { const textarea = document.createElement("textarea"); textarea.value = shareText; textarea.style.position = "fixed"; textarea.style.left = "-9999px"; textarea.style.top = "-9999px"; document.body.appendChild(textarea); textarea.focus(); textarea.select(); document.execCommand("copy"); textarea.remove(); showShareToast(); } } let shareToastTimer = 0; function showShareToast() { let toast = document.getElementById("share-copy-toast"); if (!toast) { toast = document.createElement("div"); toast.id = "share-copy-toast"; toast.className = "share-copy-toast"; toast.textContent = "\u590D\u5236\u6210\u529F"; document.body.appendChild(toast); } window.clearTimeout(shareToastTimer); toast.classList.add("show"); shareToastTimer = window.setTimeout(() => { toast.classList.remove("show"); }, 2500); } function loadingPage(text) { return ` <main class="page"> <div class="loading-card"> ${escapeHtml(text)} </div> </main> `; } function errorPage(text) { return ` <main class="page"> <div class="error-card"> ${escapeHtml(text)} </div> </main> `; } const GLOBAL_UI_CONFIG = { chatIcon: "https://static.wixstatic.com/media/89bcb8_302ea5b1b73c4c6d916c0686e36c3764~mv2.png", chatUrl: "https://dify.mercuremacarthur.pics/chat/UANAvSN6caoeuTvP", chatTip: "\u2764\uFE0F\u5E08\u5144\u597D\uFF0C\u6211\u662F\u5728\u7EBF\u7B54\u7591\u52A9\u624B\uFF01" }; function ensureGlobalChat() { if (document.getElementById("my-chat-btn")) { return; } const root = document.createElement("div"); root.id = "global-chat-root"; root.innerHTML = ` <button id="my-chat-btn" type="button" aria-label="\u6253\u5F00\u5728\u7EBF\u7B54\u7591\u52A9\u624B" > <img src="${escapeHtml(GLOBAL_UI_CONFIG.chatIcon)}" alt="\u5728\u7EBF\u7B54\u7591\u52A9\u624B" > </button> <div id="my-chat-tip" role="status" > ${escapeHtml(GLOBAL_UI_CONFIG.chatTip)} </div> <div id="my-chat-wrapper" aria-hidden="true" > <button id="my-chat-close" type="button" aria-label="\u5173\u95ED\u5728\u7EBF\u7B54\u7591\u52A9\u624B" >\u00D7</button> <iframe src="${escapeHtml(GLOBAL_UI_CONFIG.chatUrl)}" title="\u5728\u7EBF\u7B54\u7591\u52A9\u624B" loading="lazy" ></iframe> </div> `; document.body.appendChild(root); const chatBtn = document.getElementById("my-chat-btn"); const chatWrapper = document.getElementById("my-chat-wrapper"); const chatClose = document.getElementById("my-chat-close"); const setChatOpen = open => { if (!chatWrapper) return; chatWrapper.classList.toggle("open", open); chatWrapper.setAttribute("aria-hidden", open ? "false" : "true"); }; if (chatBtn) { chatBtn.addEventListener("click", () => { setChatOpen(!chatWrapper.classList.contains("open")); }); } if (chatClose) { chatClose.addEventListener("click", () => setChatOpen(false)); } window.setTimeout(() => { const tip = document.getElementById("my-chat-tip"); if (tip) { tip.remove(); } }, 8000); } function initGlobalTools() { if (document.documentElement.dataset .globalToolsReady === "1") { return; } document.documentElement.dataset .globalToolsReady = "1"; ensureGlobalChat(); } 

const renderStaticPrefetchCache = new Set();

function prefetchRenderStaticLinks(limit = 8) {
  if (!IS_RENDER) return;

  const links = Array.from(document.querySelectorAll('a[href^="/fofa/"]'));
  let count = 0;

  for (const link of links) {
    if (count >= limit) break;

    const href = String(link.getAttribute("href") || "").trim();
    if (!href || renderStaticPrefetchCache.has(href)) continue;

    renderStaticPrefetchCache.add(href);
    count += 1;

    fetch(href, {
      method: "GET",
      credentials: "same-origin",
      cache: "force-cache"
    }).catch(() => {});
  }
}

function scheduleRenderStaticPrefetch() {
  if (!IS_RENDER) return;

  const run = () => prefetchRenderStaticLinks(8);

  if ("requestIdleCallback" in window) {
    requestIdleCallback(run, { timeout: 1500 });
  } else {
    setTimeout(run, 300);
  }
}

const renderPostPrefetchCache = new Set();
const renderPostDataCache = new Map();

function prefetchRenderPosts(limit = 6) {
  if (!IS_RENDER) return;

  const links = Array.from(document.querySelectorAll('a[href^="#/"]'));
  const targets = [];

  for (const link of links) {
    const href = String(link.getAttribute("href") || "");
    const match = href.match(/^#\/([123])\/(\d+)$/);
    if (!match) continue;

    const site = match[1];
    const tid = match[2];
    const key = `${site}:${tid}`;

    if (renderPostPrefetchCache.has(key)) continue;

    const rect = link.getBoundingClientRect();
    const visible =
      rect.bottom >= 0 &&
      rect.top <= (window.innerHeight || document.documentElement.clientHeight) * 1.5;

    if (!visible && targets.length >= limit) continue;

    renderPostPrefetchCache.add(key);
    targets.push({ site, tid });

    if (targets.length >= limit) break;
  }

  targets.forEach(({ site, tid }) => {
    fetch(`${API_BASE}/api/post.php?s=${encodeURIComponent(site)}&tid=${encodeURIComponent(tid)}`, {
      credentials: "same-origin",
      cache: "force-cache"
    })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (data && data.ok) {
          renderPostDataCache.set(`${site}:${tid}`, data);
        }
      })
      .catch(() => {});
  });
}

function scheduleRenderPostPrefetch() {
  if (!IS_RENDER) return;
  const run = () => prefetchRenderPosts(6);

  if ("requestIdleCallback" in window) {
    requestIdleCallback(run, { timeout: 1200 });
  } else {
    setTimeout(run, 250);
  }
}

function router() { const route = getRoute(); const postMatch = route.path.match(/^#\/([123])\/(\d+)$/); if (postMatch) { renderPost(Number(postMatch[1]), postMatch[2]); return; } const dirMatch = route.path.match(/^#\/([123])\/f\/(\d+)$/); if (dirMatch) { renderDirectory(Number(dirMatch[1]), dirMatch[2]); setTimeout(scheduleRenderPostPrefetch, 400); return; } const siteMatch = route.path.match(/^#\/([123])\/?$/); if (siteMatch) { renderSite(Number(siteMatch[1])); setTimeout(scheduleRenderPostPrefetch, 400); return; } renderHome(); setTimeout(scheduleRenderPostPrefetch, 400); } window.addEventListener("hashchange", router); if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", initGlobalTools, { once: true }); } else { initGlobalTools(); } router();
250
