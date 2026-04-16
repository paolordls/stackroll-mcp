/**
 * Stackroll MCP server.
 *
 * Exposes three tools over the public REST API at https://api.stackroll.dev:
 *   - get_todays_jobs     : today's 100 fresh remote SWE jobs
 *   - get_archive_jobs    : jobs for a specific past date (within 90 days)
 *   - get_job_details     : single job by id, fully hydrated
 *
 * No auth. Override the API base for development with STACKROLL_API_BASE.
 */
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

const API_BASE = process.env.STACKROLL_API_BASE ?? "https://api.stackroll.dev";
const USER_AGENT = `stackroll-mcp/0.1.0 (+https://stackroll.dev/mcp)`;

const server = new Server(
  { name: "stackroll", version: "0.1.0" },
  { capabilities: { tools: {} } },
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "get_todays_jobs",
      description:
        "Get today's 100 fresh remote software engineering jobs. Pre-curated from sources like HN 'Who is hiring?', sorted by signal_score descending. Every job includes role, company, stack, compensation, timezone, and apply URL. Use this as the default query — no search/filter args because the sort IS the product.",
      inputSchema: {
        type: "object",
        properties: {
          limit: {
            type: "number",
            description: "Max jobs to return (1-100). Default 20.",
            minimum: 1,
            maximum: 100,
            default: 20,
          },
        },
      },
    },
    {
      name: "get_archive_jobs",
      description:
        "Get the daily-page snapshot for a specific past date. Available for up to 90 days back.",
      inputSchema: {
        type: "object",
        required: ["date"],
        properties: {
          date: {
            type: "string",
            description: "ISO date, e.g. '2026-04-15'.",
            pattern: "^\\d{4}-\\d{2}-\\d{2}$",
          },
          limit: {
            type: "number",
            description: "Max jobs to return (1-100). Default 20.",
            minimum: 1,
            maximum: 100,
            default: 20,
          },
        },
      },
    },
    {
      name: "get_job_details",
      description:
        "Get the full details for a single job, including the original source.raw_text. Use this when the user wants to see the full JD for a job returned by get_todays_jobs or get_archive_jobs.",
      inputSchema: {
        type: "object",
        required: ["id"],
        properties: {
          id: {
            type: "string",
            description: "Job id, e.g. 'sr_2026-04-15_042'.",
            pattern: "^sr_\\d{4}-\\d{2}-\\d{2}_\\d{3}$",
          },
        },
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args = {} } = req.params;
  switch (name) {
    case "get_todays_jobs": {
      const limit = clampLimit(args.limit);
      const data = await apiFetch<{ jobs: unknown[]; date: string; count: number }>(`/v1/today`);
      const jobs = data.jobs.slice(0, limit);
      return textResult({ date: data.date, count: jobs.length, jobs });
    }
    case "get_archive_jobs": {
      const date = String(args.date ?? "");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return errorResult(`Invalid date: "${date}". Expected YYYY-MM-DD.`);
      }
      const limit = clampLimit(args.limit);
      const data = await apiFetch<{ jobs: unknown[]; date: string; count: number }>(
        `/v1/archive/${date}`,
      );
      const jobs = data.jobs.slice(0, limit);
      return textResult({ date: data.date, count: jobs.length, jobs });
    }
    case "get_job_details": {
      const id = String(args.id ?? "");
      if (!/^sr_\d{4}-\d{2}-\d{2}_\d{3}$/.test(id)) {
        return errorResult(`Invalid id: "${id}". Expected sr_YYYY-MM-DD_NNN.`);
      }
      const job = await apiFetch<unknown>(`/v1/jobs/${id}`);
      return textResult(job);
    }
    default:
      return errorResult(`Unknown tool: ${name}`);
  }
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function apiFetch<T>(path: string): Promise<T> {
  const r = await fetch(`${API_BASE}${path}`, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
  });
  if (!r.ok) {
    const body = await r.text().catch(() => "");
    throw new Error(`Stackroll API ${r.status}: ${body.slice(0, 300)}`);
  }
  return (await r.json()) as T;
}

function clampLimit(v: unknown): number {
  const n = typeof v === "number" ? v : Number(v ?? 20);
  if (!Number.isFinite(n)) return 20;
  return Math.max(1, Math.min(100, Math.floor(n)));
}

function textResult(body: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(body, null, 2) }],
  };
}

function errorResult(message: string) {
  return {
    isError: true,
    content: [{ type: "text" as const, text: message }],
  };
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

const transport = new StdioServerTransport();
await server.connect(transport);
