"""
HTML earnings scraper for gig platform mock screens.

Parses Zorva-standard scraping attributes:
  - class="earnings-daily/weekly/monthly/total" + data-amount="<numeric INR>"
  - class="txn-value"   + data-amount="<numeric INR>"
  - class="txn-date"    (text content)
  - <title> tag         (used for platform detection)
"""

from __future__ import annotations

import os
import re
from datetime import date, datetime
from typing import Any

from bs4 import BeautifulSoup

# ── Platform detection ────────────────────────────────────────────────────────

_TITLE_KEYWORDS: dict[str, str] = {
    "uber": "uber",
    "swiggy": "swiggy",
    "zomato": "zomato",
    "ola": "ola",
    "zepto": "zepto",
    "blinkit": "blinkit",
    "rapido": "rapido",
    "porter": "porter",
}

_MOCK_SCREENS_DIR = os.path.join(os.path.dirname(__file__), "..", "mock_screens")

SUPPORTED_PLATFORMS = list(_TITLE_KEYWORDS.keys())


def detect_platform(soup: BeautifulSoup) -> str:
    """Detect platform name from page <title> or visible headings."""
    title_tag = soup.find("title")
    text = title_tag.get_text().lower() if title_tag else ""
    for keyword, name in _TITLE_KEYWORDS.items():
        if keyword in text:
            return name
    # fallback: scan first heading
    for tag in ("h1", "h2", ".logo-name", ".logo-text", ".p-name"):
        el = soup.select_one(tag)
        if el:
            heading = el.get_text().lower()
            for keyword, name in _TITLE_KEYWORDS.items():
                if keyword in heading:
                    return name
    return "unknown"


def _safe_amount(raw: str | None) -> float:
    """Convert a raw data-amount attribute to a signed float (handles negatives)."""
    if raw is None:
        return 0.0
    try:
        return float(raw)
    except ValueError:
        return 0.0


# ── Core parser ───────────────────────────────────────────────────────────────

def parse_earnings_html(html_content: str, platform_override: str | None = None) -> dict[str, Any]:
    """
    Parse an earnings HTML string and return structured income data.

    Returns:
        {
          "platform": str,
          "earnings": { "daily": float, "weekly": float, "monthly": float, "total": float },
          "transactions": [ { "amount": float, "date": str } ],
          "partner_name": str | None,
          "partner_id":   str | None,
        }
    """
    soup = BeautifulSoup(html_content, "html.parser")

    platform = platform_override or detect_platform(soup)

    # Earnings summary values
    def _get(cls: str) -> float:
        el = soup.find(class_=cls)
        return _safe_amount(el.get("data-amount")) if el else 0.0

    earnings = {
        "daily":   _get("earnings-daily"),
        "weekly":  _get("earnings-weekly"),
        "monthly": _get("earnings-monthly"),
        "total":   _get("earnings-total"),
    }

    # Individual transactions  (skip payout-level credits = large amounts ≥ weekly)
    transactions: list[dict] = []
    for txn_el in soup.find_all(class_="txn-value"):
        raw_amt = _safe_amount(txn_el.get("data-amount"))
        if raw_amt <= 0:
            continue  # skip deductions / zeros
        # Walk up to find a txn-date in the same card/row (up to 3 levels)
        date_str = ""
        node = txn_el
        for _ in range(4):
            node = node.parent
            if node is None:
                break
            date_el = node.find(class_="txn-date")
            if date_el:
                date_str = date_el.get_text(strip=True)
                break
        transactions.append({"amount": raw_amt, "date": date_str})

    # Partner metadata (best-effort)
    partner_name_el = soup.find(id="partner-name") or soup.find(class_="ri-name") or soup.find(class_="ca-name") or soup.find(class_="dc-name")
    partner_id_el = soup.find(id="partner-meta") or soup.find(class_="ri-meta") or soup.find(class_="ca-meta") or soup.find(class_="dc-meta")

    partner_name = partner_name_el.get_text(strip=True) if partner_name_el else None
    partner_id_raw = partner_id_el.get_text(strip=True) if partner_id_el else ""
    # Extract ID like BLK-DL-224819
    id_match = re.search(r"[A-Z]{2,4}-[A-Z]{2}-\d{4,8}", partner_id_raw)
    partner_id = id_match.group(0) if id_match else None

    return {
        "platform": platform,
        "earnings": earnings,
        "transactions": transactions,
        "transaction_count": len(transactions),
        "partner_name": partner_name,
        "partner_id": partner_id,
    }


# ── Mock file loader ──────────────────────────────────────────────────────────

def load_mock_html(platform: str) -> str:
    """Load the mock earnings HTML file for a given platform name."""
    filename = f"{platform.lower()}_earnings.html"
    path = os.path.normpath(os.path.join(_MOCK_SCREENS_DIR, filename))

    # Security: ensure resolved path stays inside _MOCK_SCREENS_DIR
    real_base = os.path.realpath(_MOCK_SCREENS_DIR)
    real_path = os.path.realpath(path)
    if not real_path.startswith(real_base + os.sep) and real_path != real_base:
        raise ValueError(f"Invalid platform: {platform!r}")

    if not os.path.isfile(real_path):
        raise FileNotFoundError(f"No mock screen found for platform '{platform}'")

    with open(real_path, "r", encoding="utf-8") as f:
        return f.read()


def scrape_mock_platform(platform: str) -> dict[str, Any]:
    """Load and parse the mock earnings screen for a platform."""
    html = load_mock_html(platform)
    return parse_earnings_html(html, platform_override=platform.lower())
