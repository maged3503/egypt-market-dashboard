#!/usr/bin/env python3
"""Fetch and publish the latest EGX-related headlines from FoudaLens public news page."""
import json
import re
from datetime import datetime, timezone
from urllib.parse import urljoin, urlparse
from urllib.request import Request, urlopen
from html.parser import HTMLParser

SOURCE_URL = "https://foudalens.com/en/news"
OUT_FILE = "news.json"

class NewsLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.items = []
        self.active = None
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "a" and attrs.get("href"):
            href = urljoin(SOURCE_URL, attrs["href"])
            path = urlparse(href).path
            if urlparse(href).netloc.endswith("foudalens.com") and re.search(r"/en/news/[^/]+", path):
                self.active = {"url": href, "text": ""}
    def handle_data(self, data):
        if self.active is not None:
            self.active["text"] += " " + data
    def handle_endtag(self, tag):
        if tag == "a" and self.active is not None:
            title = re.sub(r"\\s+", " ", self.active["text"]).strip()
            if len(title) >= 18 and not title.lower().startswith(("read more", "next", "previous")):
                self.items.append({"title": title, "url": self.active["url"]})
            self.active = None

request = Request(SOURCE_URL, headers={"User-Agent": "Mozilla/5.0 (compatible; EGXDashboardNewsBot/1.0)"})
with urlopen(request, timeout=25) as response:
    page = response.read().decode("utf-8", errors="replace")
parser = NewsLinks()
parser.feed(page)
seen, headlines = set(), []
for item in parser.items:
    key = item["url"]
    if key not in seen:
        seen.add(key)
        headlines.append(item)
    if len(headlines) >= 25:
        break
if len(headlines) < 3:
    raise SystemExit(f"News page scrape returned only {len(headlines)} usable links; keeping existing feed.")
payload = {
    "source": "FoudaLens · EGX news and disclosures",
    "sourceUrl": SOURCE_URL,
    "updatedAt": datetime.now(timezone.utc).isoformat(),
    "items": headlines,
}
with open(OUT_FILE, "w", encoding="utf-8") as f:
    json.dump(payload, f, ensure_ascii=False, indent=2)
print(f"Saved {len(headlines)} headlines to {OUT_FILE}")
