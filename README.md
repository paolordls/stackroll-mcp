# @stackroll/mcp

MCP server for [Stackroll](https://stackroll.dev) — **100 fresh remote SWE jobs every day**, queryable from any MCP-capable AI agent.

No auth. No API key. Zero config.

## Install

### Claude Desktop

Edit `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or the Windows equivalent:

```json
{
  "mcpServers": {
    "stackroll": {
      "command": "npx",
      "args": ["-y", "@stackroll/mcp"]
    }
  }
}
```

Restart Claude Desktop.

### Cursor

`~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "stackroll": {
      "command": "npx",
      "args": ["-y", "@stackroll/mcp"]
    }
  }
}
```

### Windsurf, Zed, VS Code (Continue / Cline)

Same shape — add a `stackroll` entry to the MCP servers section of your client's config.

## Tools

| Tool | Description |
|---|---|
| `get_todays_jobs` | Today's top 100 remote SWE jobs, sorted by signal_score. Optional `limit` (1-100, default 20). |
| `get_archive_jobs` | Daily-page snapshot for a past date (within 90 days). Requires `date` (YYYY-MM-DD); optional `limit`. |
| `get_job_details` | Full details for a single job including the original raw text. Requires `id` (sr_YYYY-MM-DD_NNN). |

No `search` or `filter` tool by design — the curation IS the product. Agents that need to filter should call `get_todays_jobs` and filter the returned JSON client-side.

## Example session

> **You:** Any good staff-level remote backend jobs in Europe today?
>
> **Agent:** *(calls `get_todays_jobs`, filters stack ∋ backend tech and timezone_band ~ Europe)*
>
> Top 3 for Europe today:
> 1. Spacelift — Senior Software Engineer (Go, Terraform). $80–110K + equity. Europe ±3.
> 2. Goodchat — Full Stack Engineer (TypeScript, SvelteKit). €100–125K. CET.
> 3. …

## Development

```bash
pnpm install
pnpm build            # bundles to dist/index.js with shebang
pnpm start            # runs the server over stdio

# Point at a local API for development:
STACKROLL_API_BASE=http://localhost:8787 pnpm start
```

## About Stackroll

100 fresh remote software-engineering jobs every day, published at 09:00 UTC. Free public feed at [stackroll.dev/today](https://stackroll.dev/today), REST API at [api.stackroll.dev](https://api.stackroll.dev), newsletter, and this MCP server. [Source on GitHub](https://github.com/paolordls).

## License

MIT
