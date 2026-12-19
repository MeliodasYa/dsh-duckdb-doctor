/**
 * dsh-duckdb-doctor — Browser UI (Apple HIG DuckDB Doctor Workbench, zero external deps).
 */
window.__ModuleLoader__.load({
  id: "dsh-duckdb-doctor",
  factory: (require) => {
    const React = require("react");
    const { useState, useEffect, useCallback } = React;
    const h = React.createElement;

    const PANEL_ID = "dsh-duckdb-doctor-panel";
    const SIDE_ID = "dsh-duckdb-doctor-side";
    const API_BASE = "/dsh-duckdb-doctor/api";
    const STYLE_ID = "dsh-duckdb-doctor-style";

    const I18N = {
      "en": {
        "filesScanned": "Files",
        "critical": "Critical",
        "liveAlerts": "Live Alerts",
        "scanning": "Auditing...",
        "title": "DuckDB Doctor",
        "subtitle": "External Access LFI · execute() SQLi · Untrusted read_csv · No Memory Cap · S3 Creds",
        "auditTab": "DuckDB Risks",
        "guardTab": "Lockdown SQL Gen",
        "hits": "DuckDB Risks",
        "scanBtn": "Audit DuckDB",
        "genBtn": "Generate Lockdown Init",
        "noScan": "Click Audit DuckDB to stop SQL queries reading /etc/passwd via read_csv_auto().",
        "cleanMsg": "DuckDB locks down external access, binds parameters, and caps memory and threads."
      },
      "zh": {
        "filesScanned": "已扫文件",
        "critical": "高危",
        "liveAlerts": "写入告警",
        "scanning": "正在审计...",
        "title": "DuckDB Doctor 嵌入式分析安全诊断",
        "subtitle": "外设访问读本地 · execute 拼接注入 · 危险文件读取 · 缺内存上限 · 硬写 S3 密钥",
        "auditTab": "DuckDB 风险",
        "guardTab": "锁定脚本生成",
        "hits": "DuckDB 风险",
        "scanBtn": "审计 DuckDB",
        "genBtn": "生成锁定初始化 SQL",
        "noScan": "点击「审计 DuckDB」，封死不可信查询借 read_csv_auto 读取服务器敏感文件的路径。",
        "cleanMsg": "已禁用外部访问、锁定配置、参数化执行并封顶内存与线程！"
      }
    };

    const CSS = `
.dk-root { --dk-bg:#f5f5f7; --dk-surface:#ffffff; --dk-glass:rgba(255,255,255,0.78); --dk-fill:rgba(118,118,128,0.12); --dk-border:rgba(60,60,67,0.12); --dk-text:#1d1d1f; --dk-text-2:rgba(29,29,31,0.68); --dk-blue:#0071e3; --dk-green:#248a3d; --dk-red:#d70015; --dk-red-tint:rgba(255,59,48,0.14); --dk-font:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","PingFang SC",sans-serif; --dk-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace; font-family:var(--dk-font); color:var(--dk-text); background:var(--dk-bg); height:100%; display:flex; flex-direction:column; overflow:hidden; -webkit-font-smoothing:antialiased; }
html.dark .dk-root,[data-theme="dark"] .dk-root,[data-color-mode="dark"] .dk-root { --dk-bg:#000000; --dk-surface:#1c1c1e; --dk-glass:rgba(28,28,30,0.78); --dk-fill:rgba(118,118,128,0.24); --dk-border:rgba(255,255,255,0.12); --dk-text:#f5f5f7; --dk-text-2:rgba(245,245,247,0.70); --dk-blue:#0a84ff; --dk-green:#30d158; --dk-red:#ff453a; --dk-red-tint:rgba(255,69,58,0.18); }
@media (prefers-color-scheme:dark) { .dk-root { --dk-bg:#000000; --dk-surface:#1c1c1e; --dk-glass:rgba(28,28,30,0.78); --dk-fill:rgba(118,118,128,0.24); --dk-border:rgba(255,255,255,0.12); --dk-text:#f5f5f7; --dk-text-2:rgba(245,245,247,0.70); --dk-blue:#0a84ff; --dk-green:#30d158; --dk-red:#ff453a; --dk-red-tint:rgba(255,69,58,0.18); } }
.dk-num { font-variant-numeric:tabular-nums; }
.dk-bar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; background:var(--dk-glass); backdrop-filter:blur(20px) saturate(180%); border-bottom:1px solid var(--dk-border); flex-wrap:wrap; }
.dk-seg { display:inline-flex; padding:2px; gap:2px; background:var(--dk-fill); border-radius:10px; }
.dk-seg button { border:0; background:transparent; color:var(--dk-text-2); font-size:12px; font-weight:500; padding:4px 10px; border-radius:8px; cursor:pointer; }
.dk-seg button[aria-selected="true"] { background:var(--dk-surface); color:var(--dk-text); box-shadow:0 1px 3px rgba(0,0,0,0.12); }
.dk-btn { border:0; border-radius:9999px; font-size:12px; font-weight:500; padding:6px 13px; cursor:pointer; background:var(--dk-fill); color:var(--dk-text); }
.dk-btn-primary { background:var(--dk-blue); color:#fff; }
.dk-body { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
.dk-bento { display:grid; grid-template-columns:repeat(auto-fit,minmax(135px,1fr)); gap:10px; }
.dk-card { background:var(--dk-surface); border:1px solid var(--dk-border); border-radius:14px; padding:13px 15px; }
.dk-kpi-label { font-size:11px; color:var(--dk-text-2); font-weight:500; }
.dk-kpi-val { font-size:21px; font-weight:600; letter-spacing:-0.025em; margin-top:3px; }
.dk-pill { display:inline-flex; align-items:center; gap:6px; padding:3px 9px; border-radius:9999px; font-size:11px; font-weight:600; border:1px solid var(--dk-border); background:var(--dk-fill); cursor:pointer; }
.dk-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; font-size:11px; font-weight:600; }
.dk-area { width:100%; min-height:110px; box-sizing:border-box; background:var(--dk-fill); border:1px solid transparent; border-radius:10px; padding:9px 11px; color:var(--dk-text); font-family:var(--dk-mono); font-size:12px; outline:none; resize:vertical; }
`;

    function ensureStyle() { if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) { const el = document.createElement("style"); el.id = STYLE_ID; el.textContent = CSS; document.head.appendChild(el); } }
    function GlyphIcon({ size = 18 }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" },
        h("path", { d: "M12 4L19 12L12 20L5 12L12 4M9 11L15 11M9 14L13 14" })
      );
    }
    async function apiFetch(route, opts = {}) { const res = await fetch(`${API_BASE}${route}`, { headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts }); return res.json(); }
    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() { return this.state.error ? h("div", { className: "dk-root", style: { padding: 16 } }, String(this.state.error.message || this.state.error)) : this.props.children; }
    }

    function MainPanel({ defaultLang = "zh" }) {
      const [lang, setLang] = useState(defaultLang);
      const t = I18N[lang] || I18N.en;
      const [tab, setTab] = useState("audit");
      const [state, setState] = useState(null);
      const [scan, setScan] = useState(null);
      const [ifaceIn, setIfaceIn] = useState("memoryLimit=1GB threads=2 lockConfig=true");
      const [gRes, setGRes] = useState(null);
      const [busy, setBusy] = useState(false);

      useEffect(() => { ensureStyle(); }, []);
      const refresh = useCallback(async () => { try { const r = await apiFetch("/state"); if (r?.ok) { setState(r); if (r.lastScan) setScan(r.lastScan); } } catch {} }, []);
      useEffect(() => { refresh(); }, [refresh]);

      async function runScan() { setBusy(true); try { const r = await apiFetch("/scan", { method: "POST", body: JSON.stringify({}) }); if (r?.ok) setScan(r); } finally { setBusy(false); } }
      async function genGuard() { setBusy(true); try { setGRes(await apiFetch("/generate", { method: "POST", body: JSON.stringify({ input: ifaceIn }) })); } finally { setBusy(false); } }

      return h("div", { className: "dk-root" },
        h("div", { className: "dk-bar" },
          h("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, h(GlyphIcon, { size: 19 }),
            h("div", null, h("div", { style: { fontSize: 14, fontWeight: 600, letterSpacing: "-0.02em" } }, t.title), h("div", { style: { fontSize: 11, color: "var(--dk-text-2)" } }, t.subtitle))
          ),
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h("div", { className: "dk-seg" },
              h("button", { "aria-selected": tab === "audit", onClick: () => setTab("audit") }, t.auditTab),
              h("button", { "aria-selected": tab === "guard", onClick: () => setTab("guard") }, t.guardTab)
            ),
            h("button", { className: "dk-btn", onClick: () => setLang(lang === "zh" ? "en" : "zh") }, lang === "zh" ? "EN" : "中文"),
            h("button", { className: "dk-btn dk-btn-primary", disabled: busy, onClick: runScan }, busy ? t.scanning : t.scanBtn)
          )
        ),
        h("div", { className: "dk-body" },
          h("div", { className: "dk-bento dk-num" },
            h("div", { className: "dk-card" }, h("div", { className: "dk-kpi-label" }, t.filesScanned), h("div", { className: "dk-kpi-val" }, scan?.filesScanned ?? 0)),
            h("div", { className: "dk-card" }, h("div", { className: "dk-kpi-label" }, t.hits), h("div", { className: "dk-kpi-val", style: { color: (scan?.totalFindings || 0) > 0 ? "var(--dk-red)" : "var(--dk-green)" } }, scan?.totalFindings ?? 0)),
            h("div", { className: "dk-card" }, h("div", { className: "dk-kpi-label" }, t.critical), h("div", { className: "dk-kpi-val", style: { color: (scan?.criticalCount || 0) > 0 ? "var(--dk-red)" : "var(--dk-text)" } }, scan?.criticalCount ?? 0)),
            h("div", { className: "dk-card" }, h("div", { className: "dk-kpi-label" }, t.liveAlerts), h("div", { className: "dk-kpi-val" }, state?.liveAlerts?.length ?? 0))
          ),
          tab === "audit" && (!scan ? h("div", { className: "dk-card", style: { color: "var(--dk-text-2)", fontSize: 13 } }, t.noScan)
            : scan.totalFindings === 0 ? h("div", { className: "dk-card", style: { color: "var(--dk-green)", fontSize: 13, fontWeight: 500 } }, t.cleanMsg)
            : h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
                ...scan.findings.slice(0, 60).map((f, idx) => h("div", { key: idx, className: "dk-card" },
                  h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                    h("span", { style: { fontFamily: "var(--dk-mono)", fontWeight: 600, fontSize: 12.5 } }, `${f.file}:${f.line}:${f.column}`),
                    h("span", { className: "dk-badge", style: { background: "var(--dk-red-tint)", color: "var(--dk-red)" } }, `${f.severity} · ${f.ruleId}`)
                  ),
                  h("div", { style: { fontSize: 12, color: "var(--dk-text-2)", marginTop: 4 } }, f.message),
                  h("div", { style: { fontSize: 11.5, color: "var(--dk-green)", marginTop: 4 } }, f.fixHint)
                )))),
          tab === "guard" && h("div", { className: "dk-card", style: { display: "flex", flexDirection: "column", gap: 10 } },
            h("textarea", { className: "dk-area", value: ifaceIn, onChange: (e) => setIfaceIn(e.target.value) }),
            h("div", null, h("button", { className: "dk-btn dk-btn-primary", disabled: busy, onClick: genGuard }, t.genBtn)),
            gRes && h("pre", { style: { fontFamily: "var(--dk-mono)", fontSize: 11.5, background: "var(--dk-fill)", padding: "8px 10px", borderRadius: 10, margin: 0, overflowX: "auto" } }, gRes.code || JSON.stringify(gRes, null, 2))
          )
        )
      );
    }

    function HeaderPill({ onClick }) {
      const [scan, setScan] = useState(null);
      useEffect(() => { ensureStyle(); let a = true; const l = async () => { try { const r = await apiFetch("/state"); if (a && r?.ok) setScan(r.lastScan); } catch {} }; l(); const t = setInterval(l, 15000); return () => { a = false; clearInterval(t); }; }, []);
      const c = scan?.totalFindings ?? 0;
      return h("button", { className: "dk-pill dk-num", onClick, title: "Open DuckDB Doctor" },
        h("span", { style: { width: 7, height: 7, borderRadius: "50%", background: !scan ? "#8e8e93" : c > 0 ? "#ff3b30" : "#34c759", display: "inline-block" } }),
        h("span", null, scan ? `DUCK · ${c} risks` : "DUCK · Ready")
      );
    }

    function apply(ctx) {
      const lang = String(ctx?.locale?.current || (typeof navigator !== "undefined" ? navigator.language : "zh")).toLowerCase().startsWith("zh") ? "zh" : "en";
      const wrap = () => () => h(ErrorBoundary, null, h(MainPanel, { defaultLang: lang }));
      try {
        ctx.slots?.inject?.("main", function* () { yield ctx.slots.register({ name: "main", key: PANEL_ID }, wrap()); });
        ctx.slots?.inject?.("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 224, label: () => "DuckDB Doctor" }, () => h(GlyphIcon, { size: 18 })));
      } catch {}
      try {
        ctx.effect?.(() => ctx.sidebarRightTabs?.register?.({
          id: SIDE_ID, kind: SIDE_ID, priority: "extension", title: () => "DuckDB Doctor",
          guide: [{ id: "dkguide", order: 214, title: () => "DuckDB Doctor", description: () => "DuckDB External-Access LFI, SQLi & Resource Auditor" }],
        }), "dsh-duckdb-doctor: side tab");
        ctx.slots?.inject?.("sidebar.right.pane.tab", () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: SIDE_ID }, wrap()));
        ctx.slots?.inject?.("conversation.session.header.utilities", () => ctx.slots.register({ name: "conversation.session.header.utilities", id: "dsh-duckdb-doctor-hdr", order: 196 }, () =>
          h(HeaderPill, { onClick: () => ctx.sidebarRight?.open?.({ kind: SIDE_ID }) || ctx.layout?.openPanel?.(PANEL_ID) })
        ));
      } catch {}
    }

    return { apply, inject: ["slots", "locale", "sidebarRightTabs", "sidebarRight", "layout"] };
  },
});
