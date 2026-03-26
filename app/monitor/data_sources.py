from __future__ import annotations

import json
import re
import time
from dataclasses import dataclass
from typing import Any, Dict, List, Optional

import httpx
from bs4 import BeautifulSoup


UPBIT_BASE = "https://upbit.com"
CMC_BASE = "https://api.coinmarketcap.com/data-api/v3"

ADDRESS_PATTERN = re.compile(r"(0x[a-fA-F0-9]{40})")
CHAIN_HINT_PATTERN = re.compile(r"\b(ethereum|erc20|arbitrum|optimism|polygon|solana|bsc|binance smart chain|base|linea|avax|tron)\b", re.IGNORECASE)
TGE_KEYWORDS = ["tge", "launchpad", "launchpool", "token generation event", "ido", "ieo", "airdrop", "claim"]

# CMC 맵 캐시 (15분 TTL)
_cmc_map_cache: Dict[str, Any] = {"data": [], "ts": 0.0}
CMC_CACHE_TTL = 900  # 15분


@dataclass
class NoticeAnalysis:
  symbol: str
  title: str
  markets: List[str]
  networks: List[str]
  contract_addresses: List[str]
  tge_detected: bool
  content_excerpt: str


def _extract_symbol_from_title(title: str) -> str:
  m = re.search(r"\(([A-Z0-9]{2,12})\)", title or "")
  if m:
    return m.group(1)
  m = re.search(r"([A-Z0-9]{2,12})", title or "")
  return m.group(1) if m else ""


def _parse_markets(text: str) -> List[str]:
  markets = []
  for market in ("KRW", "BTC", "USDT"):
    if market in text:
      markets.append(market)
  return markets


def _parse_networks(text: str) -> List[str]:
  found = set()
  for match in CHAIN_HINT_PATTERN.findall(text):
    key = match.lower()
    if "erc" in key or "eth" in key or "ethereum" in key:
      found.add("ETH")
    elif "bsc" in key or "binance" in key:
      found.add("BSC")
    elif "sol" in key:
      found.add("SOL")
    elif "arbitrum" in key:
      found.add("ARB")
    elif "optimism" in key:
      found.add("OP")
    elif "polygon" in key or "matic" in key:
      found.add("MATIC")
    elif "base" in key:
      found.add("BASE")
    elif "linea" in key:
      found.add("LINEA")
    elif "avax" in key:
      found.add("AVAX")
    elif "tron" in key or "trx" in key:
      found.add("TRON")
  return sorted(found)


def _detect_tge(text: str) -> bool:
  lower = text.lower()
  return any(keyword in lower for keyword in TGE_KEYWORDS)


async def fetch_upbit_notice_analysis(url: str) -> NoticeAnalysis:
  """비동기로 업비트 공지사항을 분석합니다."""
  if not url.startswith("http"):
    url = f"{UPBIT_BASE}{url}"
  async with httpx.AsyncClient(timeout=10.0) as client:
    response = await client.get(url)
    response.raise_for_status()
  soup = BeautifulSoup(response.text, "lxml")
  title_el = soup.select_one(".tit") or soup.select_one(".tit_wrap .tit")
  title = title_el.get_text(strip=True) if title_el else ""
  content_el = soup.select_one(".notice_view_content") or soup.select_one(".qa_view_content")
  content_text = content_el.get_text("\n", strip=True) if content_el else response.text
  addresses = ADDRESS_PATTERN.findall(content_text)
  markets = _parse_markets(content_text + title)
  networks = _parse_networks(content_text + title)
  symbol = _extract_symbol_from_title(title)
  snippet = "\n".join(content_text.splitlines()[:40])
  return NoticeAnalysis(
    symbol=symbol,
    title=title,
    markets=markets,
    networks=networks,
    contract_addresses=sorted(set(addresses)),
    tge_detected=_detect_tge(content_text),
    content_excerpt=snippet,
  )


async def _cmc_get(path: str, params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
  """비동기 CMC API 호출"""
  url = f"{CMC_BASE}{path}"
  async with httpx.AsyncClient(timeout=15.0) as client:
    response = await client.get(url, params=params)
    response.raise_for_status()
  data = response.json()
  if isinstance(data, dict) and data.get("status", {}).get("error_code"):
    raise RuntimeError(json.dumps(data.get("status")))
  return data


async def _ensure_cmc_map() -> List[Dict[str, Any]]:
  """CMC 맵을 캐시하거나 갱신합니다 (15분 TTL)."""
  global _cmc_map_cache
  now = time.time()
  if _cmc_map_cache["data"] and (now - _cmc_map_cache["ts"]) < CMC_CACHE_TTL:
    return _cmc_map_cache["data"]

  data = await _cmc_get("/map/all", params={"listing_status": "active", "start": 1, "limit": 10000})
  entries = data.get("data", {}).get("cryptoCurrencyMap", [])
  _cmc_map_cache = {"data": entries, "ts": now}
  return entries


async def cmc_lookup_id(slug_or_symbol: str) -> Optional[int]:
  """CMC에서 심볼/슬러그로 ID를 조회합니다 (캐시 사용)."""
  slug = slug_or_symbol.lower()
  entries = await _ensure_cmc_map()
  for entry in entries:
    if entry.get("slug") == slug or entry.get("symbol", "").lower() == slug:
      return entry.get("id")
  return None


async def cmc_fetch_market_pairs(asset_id: int, limit: int = 50) -> List[Dict[str, Any]]:
  """CMC에서 마켓 페어 목록을 조회합니다."""
  data = await _cmc_get("/cryptocurrency/market-pairs/latest", params={"id": asset_id, "start": 1, "limit": limit})
  pairs = []
  for pair in data.get("data", {}).get("marketPairs", []):
    pairs.append({
      "exchange": pair.get("exchangeName"),
      "pair": pair.get("marketPair"),
      "price": pair.get("price"),
      "volume24h": pair.get("volume"),
      "quote": pair.get("quoteSymbol"),
      "category": pair.get("category"),
      "pairType": pair.get("pairType"),
    })
  return pairs


def summarise_premiums(pairs: List[Dict[str, Any]], reference_quote: str = "USDT") -> Dict[str, Any]:
  """마켓 페어들의 프리미엄을 계산합니다."""
  ref_prices = [p["price"] for p in pairs if p["price"] and p.get("quote") == reference_quote and (p.get("category") == "spot")]
  reference = sum(ref_prices) / len(ref_prices) if ref_prices else None
  premiums = []
  if reference:
    for pair in pairs:
      price = pair.get("price")
      if not price:
        continue
      deviation = (price - reference) / reference if reference else None
      item = dict(pair)
      item["deviation"] = deviation
      premiums.append(item)
  return {
    "reference": reference,
    "pairs": premiums if premiums else pairs,
  }
