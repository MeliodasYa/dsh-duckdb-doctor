import path from "node:path";

const EXTS = new Set([".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".mts", ".cts", ".py", ".json", ".yml", ".yaml", ".sql", ".xml", ".plist", ".env"]);

export function isEligibleFile(filePath) {
  const norm = String(filePath || "").toLowerCase();
  const base = path.basename(norm);
  if (norm.endsWith(".d.ts") || norm.endsWith(".min.js") || base === "package-lock.json" || base === "last-scan.json") return false;
  return EXTS.has(path.extname(norm));
}

function codeLines(text, ext) {
  let src = String(text || "");
  const hashComment = ext === ".py" || ext === ".yml" || ext === ".yaml" || ext === ".env";
  const sqlComment = ext === ".sql";
  if (!hashComment && !sqlComment) src = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  return src.split(/\r?\n/).map((line) => {
    if (hashComment) return line.replace(/(^|\s)#.*$/, "$1");
    if (sqlComment) return line.replace(/(^|\s)--.*$/, "$1");
    return line.replace(/(^|[^:"'\\])\/\/.*$/, "$1");
  });
}

export function scanText(rawText, fileLabel = "src/analytics.py") {
  const ext = path.extname(String(fileLabel).toLowerCase());
  const rawLines = String(rawText || "").split(/\r?\n/);
  const lines = codeLines(rawText, ext);
  const full = lines.join("\n");
  const findings = [];
  const push = (ruleId, severity, i, col, message, fixHint) => {
    findings.push({ ruleId, severity, file: fileLabel, line: i + 1, column: Math.max(1, col + 1), snippet: String(rawLines[i] || "").trim().slice(0, 140), message, fixHint });
  };

  for (let i = 0; i < lines.length; i += 1) {
    const code = lines[i];
    if (!code.trim()) continue;
    if (/duckdb\.connect\s*\(|new\s+duckdb\.Database\s*\(/.test(code)) {
      if (!/enable_external_access["']?\s*[:=]\s*["']?false/i.test(full)) {
        push("DUCKDB_EXTERNAL_ACCESS_NOT_DISABLED", "CRITICAL", i, 0,
          "DuckDB connection omits enable_external_access=false, letting SQL queries read arbitrary host files via read_csv_auto().",
          "Run SET enable_external_access = false; SET lock_configuration = true; before untrusted queries.");
      }
      if (!/memory_limit|threads/i.test(full)) {
        push("DUCKDB_MISSING_MEMORY_OR_THREAD_CAP", "MEDIUM", i, 0,
          "DuckDB connection omits memory_limit and threads caps, risking container OOM kills.",
          "Configure SET memory_limit = '1GB'; SET threads = 2;.");
      }
    }
    if (/(?:conn|con|db)\.execute\s*\([^)]*(?:f["']|\+)/.test(code)) {
      push("DUCKDB_EXECUTE_STRING_INTERPOLATION", "CRITICAL", i, 0,
        "Interpolating variables into DuckDB execute() enables SQL injection and file-function abuse.",
        "Use parameterized bindings (?, [val]).");
    }
    if (/read_(?:csv|parquet|json)(?:_auto)?\s*\([^)]*(?:f["']|\+|\{)/.test(code)) {
      push("DUCKDB_UNTRUSTED_READ_CSV_PARQUET_PATH", "CRITICAL", i, 0,
        "Passing dynamic paths/URLs into read_csv/read_parquet allows LFI or httpfs SSRF.",
        "Allowlist safe local dataset identifiers instead of interpolating paths.");
    }
    if (/SET\s+s3_(?:access_key_id|secret_access_key)\s*=\s*["'][^"']+["']/i.test(code)) {
      push("DUCKDB_HARDCODED_S3_CREDENTIALS", "CRITICAL", i, 0,
        "Hardcoding S3 keys in DuckDB SQL leaks cloud credentials into code and query logs.",
        "Use CREATE SECRET ... (TYPE S3, PROVIDER CREDENTIAL_CHAIN).");
    }
  }
  return findings;
}
