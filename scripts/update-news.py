#!/usr/bin/env python3
"""Fetch and publish Arabic Egypt market headlines from Google News RSS."""
import json
import re
from datetime import datetime, timezone
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from xml.etree import ElementTree

SOURCE_URL = "https://news.google.com/rss/search?" + urlencode({
    "q": "البورصة المصرية",
    "hl": "ar",
    "gl": "EG",
    "ceid": "EG:ar",
})
OUT_FILE = "news.json"

def contains_arabic(text):
    return re.search(r"[\u0600-\u06ff]", text) is not None

request = Request(SOURCE_URL, headers={"User-Agent": "Mozilla/5.0 (compatible; EGXDashboardNewsBot/1.0)"})
with urlopen(request, timeout=25) as response:
    feed = ElementTree.fromstring(response.read())

headlines = []
seen = set()
for item in feed.findall(".//item"):
    title = (item.findtext("title") or "").strip()
    url = (item.findtext("link") or "").strip()
    source = (item.findtext("source") or "").strip()
    if source:
        for separator in (" - ", " – ", " — "):
            suffix = separator + source
            if title.endswith(suffix):
                title = title[:-len(suffix)].strip()
                break
    if len(title) < 8 or not contains_arabic(title) or not url.startswith("https://") or url in seen:
        continue
    seen.add(url)
    headlines.append({"title": title, "url": url, "source": source or "مصدر إخباري"})
    if len(headlines) >= 25:
        break
if len(headlines) < 3:
    raise SystemExit(f"Arabic news feed returned only {len(headlines)} usable headlines; keeping existing feed.")
payload = {
    "source": "أخبار البورصة المصرية · Google News",
    "sourceUrl": SOURCE_URL,
    "updatedAt": datetime.now(timezone.utc).isoformat(),
    "items": headlines,
}
with open(OUT_FILE, "w", encoding="utf-8") as f:
    json.dump(payload, f, ensure_ascii=False, indent=2)
print(f"Saved {len(headlines)} headlines to {OUT_FILE}")
