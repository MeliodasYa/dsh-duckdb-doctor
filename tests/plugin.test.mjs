import assert from "node:assert/strict";
import test from "node:test";
import { apply as applyPlugin } from "../index.mjs";
import { generate } from "../server/generator.mjs";
import { scanText } from "../server/scanner.mjs";

test("scanner catches all 5 DuckDB security flaws", () => {
  const dirty = [
    "con = duckdb.connect(':memory:')",
    "con.execute(f'SELECT * FROM read_parquet({user_path})')",
    "SET s3_access_key_id = 'demo1';",
  ].join("\n");
  const rules = new Set(scanText(dirty, "ana.py").map((f) => f.ruleId));
  assert.equal(rules.size, 5);
  assert.equal(scanText("con = duckdb.connect(':memory:', config={'enable_external_access': 'false', 'memory_limit': '1GB'})\n", "ok.py").length, 0);
});

test("generator validates memoryLimit and emits locked-down SQL", () => {
  assert.equal(generate({ input: "memoryLimit=99TB" }).ok, false);
  const res = generate({ input: "memoryLimit=1GB threads=2 lockConfig=true" });
  assert.equal(res.ok, true);
  assert.equal(res.code.includes("SET enable_external_access = false;"), true);
  assert.equal(res.code.includes("SET lock_configuration = true;"), true);
});

test("Cordis plugin owner gate works", async () => {
  const routes = []; const tools = new Map();
  applyPlugin({
    inject: (deps, fn) => {
      if (deps.includes("tools")) fn({ tools: { register: (t) => tools.set(t.name, t) } });
      if (deps.includes("webServer")) fn({ connection: { ownerId: "u1" }, webServer: { register: (r) => routes.push(r) } });
    },
  });
  let status = 0;
  const resMock = { headersSent: false, writeHead: (s) => { status = s; }, end: () => {} };
  await routes[0].handler({ method: "GET", url: "/dsh-duckdb-doctor/api/state", headers: {} }, resMock, { principal: { kind: "guest" } });
  assert.equal(status, 403);
  await routes[0].handler({ method: "GET", url: "/dsh-duckdb-doctor/api/state", headers: {} }, resMock, { principal: { kind: "owner" } });
  assert.equal(status, 200);
  assert.equal(tools.size, 2);
});
