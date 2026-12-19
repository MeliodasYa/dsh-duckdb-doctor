# dsh-duckdb-doctor

Zero-token DuckDB embedded analytics security auditor: flags leaving enable_external_access enabled on untrusted SQL (arbitrary file read via read_csv_auto), interpolated conn.execute() SQLi, untrusted read_parquet/csv paths, missing memory_limit/threads caps, and hardcoded S3 keys.

Built for **DeepSeek Harness (`dsh`)**: zero npm dependencies, zero LLM tokens, owner-only API routes.

## Agent tools

- `duckdb_doctor_scan`: Scan DuckDB Python/JS/SQL files for unhardened enable_external_access, execute() SQLi, untrusted read_csv/parquet paths, missing memory/thread caps, and hardcoded S3 creds.
- `duckdb_doctor_generate_init`: Generate locked-down DuckDB SQL initialization script from 'memoryLimit=1GB threads=2 lockConfig=true'.

## Develop

```bash
npm run check
```

## License

MIT
