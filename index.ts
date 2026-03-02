#!/usr/bin/env node
/**
 * DataForSEO MCP Server
 * Exposes DataForSEO API endpoints as MCP tools for LOCALE™ SEO audits
 * 
 * Transport: Streamable HTTP (compatible with Claude.ai custom MCP connectors)
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import express from "express";
import { z } from "zod";
import {
  serpGoogleOrganicLive,
  keywordsDataGoogleAds,
  keywordsSuggestions,
  backlinksSummary,
  backlinksReferringDomains,
  onPageInstantPages,
  labsKeywordOverview,
  labsCompetitorsDomain,
  getUserData,
  type DataForSEOCredentials,
} from "./dataforseo-client.js";

// ─── Config ──────────────────────────────────────────────────────────────────

const PORT = parseInt(process.env.PORT || "3001", 10);

function getCredentials(): DataForSEOCredentials {
  const login = process.env.DATAFORSEO_LOGIN;
  const password = process.env.DATAFORSEO_PASSWORD;
  if (!login || !password) {
    throw new Error(
      "Missing DATAFORSEO_LOGIN and/or DATAFORSEO_PASSWORD environment variables. " +
      "Get your credentials at https://app.dataforseo.com/api-access"
    );
  }
  return { login, password };
}

// ─── Helper: safe JSON result ────────────────────────────────────────────────

function toolResult(data: unknown): { content: Array<{ type: "text"; text: string }> } {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  };
}

function errorResult(msg: string): { content: Array<{ type: "text"; text: string }>; isError: true } {
  return {
    content: [{ type: "text" as const, text: `Error: ${msg}` }],
    isError: true,
  };
}

// ─── Create MCP Server ──────────────────────────────────────────────────────

const server = new McpServer({
  name: "dataforseo-mcp",
  version: "1.0.0",
});

// ═══════════════════════════════════════════════════════════════════════════════
// TOOL 1: serp_google_organic
// ═══════════════════════════════════════════════════════════════════════════════
server.tool(
  "serp_google_organic",
  "Get Google organic SERP results for a keyword and location. Returns top results with positions, URLs, titles, descriptions, and SERP features. Essential for LOCALE Phase 4 (SERP Intelligence).",
  {
    keyword: z.string().describe("The search keyword, e.g. 'seo company fort worth'"),
    location_name: z.string().default("United States").describe("Location name, e.g. 'Fort Worth,Texas,United States' or 'United States'"),
    language_code: z.string().default("en").describe("Language code, e.g. 'en'"),
    depth: z.number().default(20).describe("Number of results to return (max 100)"),
  },
  async (args) => {
    try {
      const creds = getCredentials();
      const result = await serpGoogleOrganicLive(
        creds,
        args.keyword,
        args.location_name,
        args.language_code,
        args.depth
      );
      return toolResult(result);
    } catch (e: unknown) {
      return errorResult(e instanceof Error ? e.message : String(e));
    }
  }
);

// ═══════════════════════════════════════════════════════════════════════════════
// TOOL 2: keyword_search_volume
// ═══════════════════════════════════════════════════════════════════════════════
server.tool(
  "keyword_search_volume",
  "Get search volume, CPC, competition, and monthly trends for keywords from Google Ads. Essential for LOCALE Phase 3 (Keyword Intelligence). Accepts up to 1000 keywords per request.",
  {
    keywords: z.array(z.string()).describe("Array of keywords, e.g. ['seo company fort worth', 'fort worth seo services']"),
    location_code: z.number().default(2840).describe("Location code (2840=US, 2826=UK). See DataForSEO locations endpoint."),
    language_code: z.string().default("en").describe("Language code"),
  },
  async (args) => {
    try {
      const creds = getCredentials();
      const result = await keywordsDataGoogleAds(
        creds,
        args.keywords,
        args.location_code,
        args.language_code
      );
      return toolResult(result);
    } catch (e: unknown) {
      return errorResult(e instanceof Error ? e.message : String(e));
    }
  }
);

// ═══════════════════════════════════════════════════════════════════════════════
// TOOL 3: keyword_suggestions
// ═══════════════════════════════════════════════════════════════════════════════
server.tool(
  "keyword_suggestions",
  "Get related keyword suggestions for a seed keyword, including search volume and SERP info. Useful for finding LSI keywords and content gaps.",
  {
    keyword: z.string().describe("Seed keyword"),
    location_code: z.number().default(2840).describe("Location code"),
    language_code: z.string().default("en").describe("Language code"),
  },
  async (args) => {
    try {
      const creds = getCredentials();
      const result = await keywordsSuggestions(
        creds,
        args.keyword,
        args.location_code,
        args.language_code
      );
      return toolResult(result);
    } catch (e: unknown) {
      return errorResult(e instanceof Error ? e.message : String(e));
    }
  }
);

// ═══════════════════════════════════════════════════════════════════════════════
// TOOL 4: backlinks_summary
// ═══════════════════════════════════════════════════════════════════════════════
server.tool(
  "backlinks_summary",
  "Get backlink profile summary for a domain or URL: total backlinks, referring domains, domain rank, broken links, dofollow/nofollow ratio. Essential for LOCALE Phase 6 (Link scoring).",
  {
    target: z.string().describe("Domain or URL to analyze, e.g. 'authoritysolutions.com' or full URL"),
  },
  async (args) => {
    try {
      const creds = getCredentials();
      const result = await backlinksSummary(creds, args.target);
      return toolResult(result);
    } catch (e: unknown) {
      return errorResult(e instanceof Error ? e.message : String(e));
    }
  }
);

// ═══════════════════════════════════════════════════════════════════════════════
// TOOL 5: backlinks_referring_domains
// ═══════════════════════════════════════════════════════════════════════════════
server.tool(
  "backlinks_referring_domains",
  "Get top referring domains for a target, ordered by rank. Shows which sites link to target and their authority.",
  {
    target: z.string().describe("Domain or URL to analyze"),
    limit: z.number().default(10).describe("Number of referring domains to return"),
  },
  async (args) => {
    try {
      const creds = getCredentials();
      const result = await backlinksReferringDomains(creds, args.target, args.limit);
      return toolResult(result);
    } catch (e: unknown) {
      return errorResult(e instanceof Error ? e.message : String(e));
    }
  }
);

// ═══════════════════════════════════════════════════════════════════════════════
// TOOL 6: onpage_instant
// ═══════════════════════════════════════════════════════════════════════════════
server.tool(
  "onpage_instant",
  "Analyze a single page for 100+ on-page SEO factors: title, meta, headers, word count, images, links, page speed, schema, and more. Essential for LOCALE Phase 2 (Page Analysis).",
  {
    url: z.string().describe("Full URL to analyze, e.g. 'https://www.authoritysolutions.com/tx/fort-worth/services/seo/'"),
  },
  async (args) => {
    try {
      const creds = getCredentials();
      const result = await onPageInstantPages(creds, args.url);
      return toolResult(result);
    } catch (e: unknown) {
      return errorResult(e instanceof Error ? e.message : String(e));
    }
  }
);

// ═══════════════════════════════════════════════════════════════════════════════
// TOOL 7: keyword_overview
// ═══════════════════════════════════════════════════════════════════════════════
server.tool(
  "keyword_overview",
  "Get comprehensive keyword metrics from DataForSEO Labs: search volume, keyword difficulty, CPC, competition level, SERP features, and estimated traffic. More detailed than basic search volume.",
  {
    keywords: z.array(z.string()).describe("Array of keywords to analyze"),
    location_code: z.number().default(2840).describe("Location code"),
    language_code: z.string().default("en").describe("Language code"),
  },
  async (args) => {
    try {
      const creds = getCredentials();
      const result = await labsKeywordOverview(
        creds,
        args.keywords,
        args.location_code,
        args.language_code
      );
      return toolResult(result);
    } catch (e: unknown) {
      return errorResult(e instanceof Error ? e.message : String(e));
    }
  }
);

// ═══════════════════════════════════════════════════════════════════════════════
// TOOL 8: competitors_domain
// ═══════════════════════════════════════════════════════════════════════════════
server.tool(
  "competitors_domain",
  "Find organic competitors for a domain based on shared keyword rankings. Returns competitor domains with intersection metrics. Useful for LOCALE competitor identification.",
  {
    target: z.string().describe("Target domain, e.g. 'authoritysolutions.com'"),
    location_code: z.number().default(2840).describe("Location code"),
    language_code: z.string().default("en").describe("Language code"),
  },
  async (args) => {
    try {
      const creds = getCredentials();
      const result = await labsCompetitorsDomain(
        creds,
        args.target,
        args.location_code,
        args.language_code
      );
      return toolResult(result);
    } catch (e: unknown) {
      return errorResult(e instanceof Error ? e.message : String(e));
    }
  }
);

// ═══════════════════════════════════════════════════════════════════════════════
// TOOL 9: account_status
// ═══════════════════════════════════════════════════════════════════════════════
server.tool(
  "account_status",
  "Check your DataForSEO account balance, usage, and rate limits.",
  {},
  async () => {
    try {
      const creds = getCredentials();
      const result = await getUserData(creds);
      return toolResult(result);
    } catch (e: unknown) {
      return errorResult(e instanceof Error ? e.message : String(e));
    }
  }
);

// ─── SSE Transport + Express Server ─────────────────────────────────────────

const app = express();

// CORS headers for Claude.ai — must be before routes
app.use((_req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (_req.method === "OPTIONS") {
    res.sendStatus(200);
    return;
  }
  next();
});

// Store active SSE transports
const transports = new Map<string, SSEServerTransport>();

// Health check
app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    server: "dataforseo-mcp",
    version: "1.0.0",
    tools: 9,
  });
});

// SSE endpoint — client connects here for the event stream
app.get("/sse", async (req, res) => {
  console.error(`[SSE] New connection from ${req.ip}`);
  
  const transport = new SSEServerTransport("/messages", res);
  const sessionId = transport.sessionId;
  transports.set(sessionId, transport);

  res.on("close", () => {
    console.error(`[SSE] Connection closed: ${sessionId}`);
    transports.delete(sessionId);
  });

  await server.connect(transport);
});

// Messages endpoint — client sends JSON-RPC messages here
app.post("/messages", express.json(), async (req, res) => {
  const sessionId = req.query.sessionId as string;
  const transport = transports.get(sessionId);
  
  if (!transport) {
    res.status(400).json({ error: "No active SSE session for this sessionId" });
    return;
  }

  await transport.handlePostMessage(req, res);
});

// Start
app.listen(PORT, () => {
  console.error(`═══════════════════════════════════════════════════`);
  console.error(`  DataForSEO MCP Server running on port ${PORT}`);
  console.error(`  SSE endpoint:  http://localhost:${PORT}/sse`);
  console.error(`  Health check:  http://localhost:${PORT}/health`);
  console.error(`  Tools:         9 DataForSEO tools registered`);
  console.error(`═══════════════════════════════════════════════════`);
});
