function parseKv(input) {
  const out = {};
  for (const part of String(input || "").trim().split(/\s+/)) {
    const idx = part.indexOf("=");
    if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

export function generate({ input = "memoryLimit=1GB threads=2 lockConfig=true" } = {}) {
  const kv = parseKv(input);
  const memoryLimit = kv.memoryLimit || "1GB";
  const threads = Number(kv.threads || 2);
  const lockConfig = kv.lockConfig !== "false";
  if (!/^\d+(?:MB|GB)$/i.test(memoryLimit) || !Number.isInteger(threads) || threads < 1 || threads > 64) {
    return { ok: false, error: "memoryLimit must match e.g. 512MB/2GB and threads must be 1..64." };
  }
  const lines = [
    "SET memory_limit = '" + memoryLimit.toUpperCase() + "';",
    "SET threads = " + threads + ";",
    "SET enable_external_access = false;",
    "SET allow_unsigned_extensions = false;",
    lockConfig ? "SET lock_configuration = true;" : "-- lock_configuration omitted",
  ];
  return { ok: true, memoryLimit, threads, lockConfig, code: lines.join("\n") + "\n" };
}
