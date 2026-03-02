# DataForSEO MCP Server

An MCP (Model Context Protocol) server that wraps DataForSEO's REST API into 9 tools accessible by Claude. Built specifically to power **LOCALE™ SEO audits** with real data instead of web-search estimates.

## What This Does

| Without MCP (current) | With MCP (this server) |
|---|---|
| "~200-500 monthly searches" (estimated) | "480 monthly searches, CPC $45.20, KD 72" (exact) |
| "Page appears to rank around #15+" (guessed) | "Position #17, behind Thrive at #3" (verified) |
| No backlink data available | "DA 34, 892 referring domains, 12,400 backlinks" |
| Manual competitor identification | Auto-detected organic competitors by keyword overlap |

## 9 Tools Included

| Tool | DataForSEO API | LOCALE™ Phase |
|---|---|---|
| `serp_google_organic` | SERP API → Google Organic Live | Phase 4: SERP Intelligence |
| `keyword_search_volume` | Keywords Data → Google Ads Search Volume | Phase 3: Keyword Intel |
| `keyword_suggestions` | Keywords Data → Keywords for Keywords | Phase 3: Keyword Intel |
| `keyword_overview` | DataForSEO Labs → Keyword Overview | Phase 3: Keyword Intel |
| `backlinks_summary` | Backlinks API → Summary | Phase 6: Link Scoring |
| `backlinks_referring_domains` | Backlinks API → Referring Domains | Phase 6: Link Scoring |
| `onpage_instant` | On-Page API → Instant Pages | Phase 2: Page Analysis |
| `competitors_domain` | DataForSEO Labs → Competitors Domain | Phase 4: Competitor ID |
| `account_status` | Appendix → User Data | Utility |

---

## Setup Guide

### Prerequisites

1. **DataForSEO account** — Sign up at [app.dataforseo.com](https://app.dataforseo.com)
2. **API credentials** — Get them at [app.dataforseo.com/api-access](https://app.dataforseo.com/api-access)
3. **Node.js 18+** installed
4. **A Render account** (free tier works) at [render.com](https://render.com)

### Step 1: Get DataForSEO Credentials

1. Go to [app.dataforseo.com/api-access](https://app.dataforseo.com/api-access)
2. Copy your **login** (email) and **password** (API key)
3. Note: DataForSEO gives you a free sandbox for testing

### Step 2: Deploy to Render

**Option A: One-click from GitHub (recommended)**

1. Push this project to a GitHub repo
2. Go to [render.com](https://render.com) → New → Web Service
3. Connect your GitHub repo
4. Render will auto-detect `render.yaml` settings
5. Add environment variables in the Render dashboard:
   - `DATAFORSEO_LOGIN` = your DataForSEO email
   - `DATAFORSEO_PASSWORD` = your DataForSEO API password
6. Deploy — you'll get a URL like `https://dataforseo-mcp.onrender.com`

**Option B: Manual Render setup**

1. New → Web Service → Connect repo
2. Settings:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Environment:** Node
3. Add env vars as above

### Step 3: Connect to Claude

1. Open Claude.ai → Settings → MCP Connectors (or Tools menu)
2. Add a new custom MCP connector:
   - **Name:** DataForSEO
   - **URL:** `https://your-render-url.onrender.com/sse`
3. Save and test

### Step 4: Test the Connection

In a new Claude conversation, ask:
```
Check my DataForSEO account status
```

Claude should call the `account_status` tool and return your balance/usage info.

Then try a real query:
```
Get the search volume for "seo company fort worth"
```

---

## Local Development

```bash
# Clone and install
git clone <your-repo-url>
cd dataforseo-mcp
npm install

# Set credentials
cp .env.example .env
# Edit .env with your DataForSEO credentials

# Build and run
npm run build
npm start

# Server runs at http://localhost:3001
# SSE endpoint: http://localhost:3001/sse
# Health check: http://localhost:3001/health
```

---

## How LOCALE™ Uses These Tools

When the LOCALE skill is updated to use MCP, the audit flow changes from:

```
OLD: Web search "seo company fort worth" → estimate volume from snippets → guess positions
NEW: keyword_search_volume(["seo company fort worth"]) → exact: 480/mo, CPC $45, KD 72
     serp_google_organic("seo company fort worth", "Fort Worth,Texas,United States") → exact top 20
     backlinks_summary("authoritysolutions.com") → DA, backlinks, referring domains
     onpage_instant("https://www.authoritysolutions.com/...") → 100+ on-page factors
```

This means every LOCALE™ score is backed by verified data, not estimates.

---

## Cost

DataForSEO pricing is per-request. A typical LOCALE audit uses:
- 1× SERP call (~$0.002)
- 1× Keyword volume call (~$0.001)  
- 1× Backlinks summary (~$0.002)
- 3× Competitor backlinks (~$0.006)
- 1× On-page analysis (~$0.003)

**Total per audit: ~$0.01-0.02** (roughly 1-2 cents)

---

## Project Structure

```
dataforseo-mcp/
├── src/
│   ├── index.ts              # MCP server + Express + SSE transport
│   └── dataforseo-client.ts  # DataForSEO REST API wrapper
├── package.json
├── tsconfig.json
├── render.yaml               # Render deployment config
├── Dockerfile                # Alternative Docker deployment
├── .env.example
└── README.md
```

## Troubleshooting

**"Missing DATAFORSEO_LOGIN" error**
→ Set the env vars in Render dashboard or your local .env file

**SSE connection drops**
→ Check Render logs. Free tier spins down after 15min idle — first request after sleep takes ~30s

**Claude can't find the tools**
→ Verify the SSE URL ends in `/sse`. Check Claude Settings → MCP to confirm connection is active

**DataForSEO returns empty results**
→ Check your account balance. Sandbox mode has limited data. Switch to production credentials.
