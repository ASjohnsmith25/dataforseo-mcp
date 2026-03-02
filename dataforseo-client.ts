/**
 * DataForSEO API Client
 * Wraps REST API calls with Basic Auth
 */

const DATAFORSEO_API_BASE = "https://api.dataforseo.com/v3";

export interface DataForSEOCredentials {
  login: string;
  password: string;
}

function getAuthHeader(creds: DataForSEOCredentials): string {
  const token = Buffer.from(`${creds.login}:${creds.password}`).toString("base64");
  return `Basic ${token}`;
}

async function apiCall(
  creds: DataForSEOCredentials,
  method: "GET" | "POST",
  endpoint: string,
  body?: unknown
): Promise<unknown> {
  const url = `${DATAFORSEO_API_BASE}${endpoint}`;
  const headers: Record<string, string> = {
    Authorization: getAuthHeader(creds),
    "Content-Type": "application/json",
  };

  const options: RequestInit = { method, headers };
  if (body && method === "POST") {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);
  if (!response.ok) {
    throw new Error(`DataForSEO API error: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

// ─── SERP API ────────────────────────────────────────────────────────────────

export async function serpGoogleOrganicLive(
  creds: DataForSEOCredentials,
  keyword: string,
  locationName: string,
  languageCode: string = "en",
  depth: number = 20
) {
  const payload = [
    {
      keyword,
      location_name: locationName,
      language_code: languageCode,
      depth,
      se_type: "organic",
    },
  ];
  return apiCall(creds, "POST", "/serp/google/organic/live/advanced", payload);
}

// ─── Keywords Data API ───────────────────────────────────────────────────────

export async function keywordsDataGoogleAds(
  creds: DataForSEOCredentials,
  keywords: string[],
  locationCode: number = 2840, // US default
  languageCode: string = "en"
) {
  const payload = [
    {
      keywords,
      location_code: locationCode,
      language_code: languageCode,
      date_from: getDateMonthsAgo(3),
      search_partners: false,
    },
  ];
  return apiCall(creds, "POST", "/keywords_data/google_ads/search_volume/live", payload);
}

export async function keywordsSuggestions(
  creds: DataForSEOCredentials,
  keyword: string,
  locationCode: number = 2840,
  languageCode: string = "en"
) {
  const payload = [
    {
      keyword,
      location_code: locationCode,
      language_code: languageCode,
      limit: 20,
      include_seed_keyword: true,
      include_serp_info: true,
    },
  ];
  return apiCall(creds, "POST", "/keywords_data/google_ads/keywords_for_keywords/live", payload);
}

// ─── Backlinks API ───────────────────────────────────────────────────────────

export async function backlinksSummary(
  creds: DataForSEOCredentials,
  target: string
) {
  const payload = [
    {
      target,
      internal_list_limit: 0,
      include_subdomains: true,
    },
  ];
  return apiCall(creds, "POST", "/backlinks/summary/live", payload);
}

export async function backlinksReferringDomains(
  creds: DataForSEOCredentials,
  target: string,
  limit: number = 10
) {
  const payload = [
    {
      target,
      limit,
      order_by: ["rank,desc"],
      include_subdomains: true,
    },
  ];
  return apiCall(creds, "POST", "/backlinks/referring_domains/live", payload);
}

// ─── On-Page API ─────────────────────────────────────────────────────────────

export async function onPageInstantPages(
  creds: DataForSEOCredentials,
  url: string
) {
  const payload = [
    {
      url,
      enable_javascript: true,
      enable_browser_rendering: true,
    },
  ];
  return apiCall(creds, "POST", "/on_page/instant_pages", payload);
}

// ─── DataForSEO Labs API ────────────────────────────────────────────────────

export async function labsKeywordOverview(
  creds: DataForSEOCredentials,
  keywords: string[],
  locationCode: number = 2840,
  languageCode: string = "en"
) {
  const payload = [
    {
      keywords,
      location_code: locationCode,
      language_code: languageCode,
    },
  ];
  return apiCall(creds, "POST", "/dataforseo_labs/google/keyword_overview/live", payload);
}

export async function labsCompetitorsDomain(
  creds: DataForSEOCredentials,
  target: string,
  locationCode: number = 2840,
  languageCode: string = "en"
) {
  const payload = [
    {
      target,
      location_code: locationCode,
      language_code: languageCode,
      limit: 10,
    },
  ];
  return apiCall(creds, "POST", "/dataforseo_labs/google/competitors_domain/live", payload);
}

// ─── Utility ────────────────────────────────────────────────────────────────

function getDateMonthsAgo(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  return d.toISOString().split("T")[0]!;
}

export async function getUserData(creds: DataForSEOCredentials) {
  return apiCall(creds, "GET", "/appendix/user_data");
}
