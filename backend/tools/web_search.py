import asyncio
import re

import httpx

from config import settings

BRAVE_WEB_SEARCH_URL = "https://api.search.brave.com/res/v1/web/search"

_HEADERS = {
    "Accept": "application/json",
    "X-Subscription-Token": "",  # set per-request from settings
}
_BASE_PARAMS = {
    "search_lang": "en",
    "safesearch": "moderate",
    "count": 5,
}


async def search_competitors(location: str, biz_type: str) -> str:
    """
    Two-step web search strategy:
      1. Discovery — find the top 5 well-known businesses for this location + type.
      2. Detail     — search those business names for menu/price/review context.
    Returns a combined text block for injection into the Researcher prompt.
    Returns empty string if key not configured or both searches yield nothing.
    """
    if not settings.brave_search_api_key:
        return ""

    # Step 1: discover top business names
    discovery_query = f"top best {biz_type} in {location} Surabaya recommended"
    discovery_results = await _web_search(discovery_query)

    if not discovery_results:
        return ""

    # Step 2: build a detail query from extracted names, then wait 1 s (rate limit)
    names = _extract_names(discovery_results)
    await asyncio.sleep(1)

    detail_results: list[dict] = []
    if names:
        names_str = " ".join(f'"{n}"' for n in names[:5])
        detail_query = f"{names_str} {location} Surabaya menu price review"
        detail_results = await _web_search(detail_query)

    # Format output for the LLM
    parts: list[str] = []

    if discovery_results:
        lines = [
            f"- {r.get('title', '')}: {r.get('description', '')}"
            for r in discovery_results
            if r.get("title")
        ]
        if lines:
            parts.append("=== Top Businesses Found ===\n" + "\n".join(lines))

    if detail_results:
        lines = [
            f"- {r.get('title', '')}: {r.get('description', '')}"
            for r in detail_results
            if r.get("title")
        ]
        if lines:
            parts.append("=== Business Details (Menu & Price) ===\n" + "\n".join(lines))

    return "\n\n".join(parts)


async def _web_search(query: str) -> list[dict]:
    """Executes a single Brave Web Search and returns the raw result list."""
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(
                BRAVE_WEB_SEARCH_URL,
                headers={
                    **_HEADERS,
                    "X-Subscription-Token": settings.brave_search_api_key,
                },
                params={**_BASE_PARAMS, "q": query},
            )
            response.raise_for_status()
            data = response.json()

        results = (data.get("web") or {}).get("results") or []
        if not results:
            print(f"[Web Search] No results for: {query!r}")
        return results

    except httpx.HTTPStatusError as e:
        print(f"[Web Search] HTTP {e.response.status_code}: {e.response.text[:300]}")
        return []
    except Exception as e:
        print(f"[Web Search] Error: {e}")
        return []


def _extract_names(results: list[dict]) -> list[str]:
    """
    Best-effort extraction of business names from search result titles.
    Splits on common separators (-, |, –, :) and takes the first segment
    if it looks like a short proper name rather than a list headline.
    """
    names: list[str] = []
    for r in results:
        title = r.get("title", "").strip()
        if not title:
            continue

        # Split on separators and take the first segment
        segment = re.split(r"\s[-|–:]\s", title)[0].strip()

        # Skip if it looks like a list headline ("10 Best Coffee Shops in...")
        if re.match(r"^\d+\s", segment):
            continue

        if 3 <= len(segment) <= 50:
            names.append(segment)

    return names[:5]
