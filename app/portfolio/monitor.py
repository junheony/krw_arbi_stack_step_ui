import os
import yaml
import asyncio
import httpx
from typing import Dict, Any, List, Optional

PORTFOLIO_YAML = os.environ.get('PORTFOLIO_YAML', './config/portfolio.yaml')

async def _fetch_upbit_price(market: str) -> Optional[float]:
  """업비트 시세를 조회합니다."""
  if not market:
    return None
  try:
    url = "https://api.upbit.com/v1/ticker"
    async with httpx.AsyncClient(timeout=5.0) as client:
      r = await client.get(url, params={"markets": market})
      r.raise_for_status()
      data = r.json()
      # API 응답 검증
      if not isinstance(data, list) or len(data) == 0:
        return None
      trade_price = data[0].get("trade_price")
      if trade_price is None:
        return None
      return float(trade_price)
  except (httpx.HTTPError, ValueError, TypeError, IndexError):
    return None
  except Exception:
    return None

async def _resolve_price(source: Dict[str, Any]) -> Optional[float]:
  """가격 소스에서 시세를 조회합니다."""
  if not source:
    return None

  typ = source.get("type") or source.get("source")
  if typ == "upbit":
    market = source.get("market")
    if market:
      return await _fetch_upbit_price(market)

  api_url = source.get("api_url")
  if api_url:
    try:
      async with httpx.AsyncClient(timeout=5.0) as client:
        r = await client.get(api_url)
        r.raise_for_status()
        data = r.json()
        path = source.get("api_path")
        if path:
          for key in path.split("."):
            if isinstance(data, dict):
              data = data.get(key)
            elif isinstance(data, list) and key.isdigit():
              # 배열 인덱스 지원 (예: "result.0.price")
              idx = int(key)
              data = data[idx] if idx < len(data) else None
            else:
              data = None
            if data is None:
              break
        if isinstance(data, (int, float)):
          return float(data)
        if isinstance(data, str):
          try:
            return float(data)
          except ValueError:
            return None
    except (httpx.HTTPError, ValueError, TypeError, IndexError):
      return None
    except Exception:
      return None

  # 정적 가격 사용
  if "price" in source and source["price"] is not None:
    try:
      return float(source["price"])
    except (ValueError, TypeError):
      return None

  return None

async def get_overview(extra_symbol: str | None = None) -> Dict[str, Any]:
  """포트폴리오 개요를 조회합니다."""
  try:
    with open(PORTFOLIO_YAML, "r", encoding="utf-8") as f:
      cfg = yaml.safe_load(f) or {}
  except FileNotFoundError:
    cfg = {}
  except Exception:
    cfg = {}
  raw_cex = cfg.get("cex", [])
  cex_list: List[Dict[str, Any]] = []
  for entry in raw_cex:
    sanitized = {k: v for k, v in entry.items() if k not in {"api_key", "api_secret", "secret"}}
    sanitized["api_configured"] = bool(entry.get("api_key") or entry.get("api_secret") or entry.get("secret"))
    cex_list.append(sanitized)

  raw_dex = cfg.get("dex", [])
  dex_list: List[Dict[str, Any]] = []
  for entry in raw_dex:
    sanitized = dict(entry)
    dex_list.append(sanitized)

  tickers = cfg.get("tickers", [])
  if extra_symbol:
    sym = (extra_symbol or "").strip().upper()
    if sym and not any(t.get("symbol", "").upper() == sym for t in tickers):
      tickers = tickers + [{
        "symbol": sym,
        "cex": {
          "type": "upbit",
          "market": f"KRW-{sym}",
          "link": f"https://upbit.com/exchange?code=CRIX.UPBIT.KRW-{sym}"
        },
        "dex": {
          "source": "placeholder",
          "price": None,
          "link": None
        },
        "note": "자동 추적 심볼"
      }]

  price_tasks = []
  for item in tickers:
    cex_src = item.get("cex") or {}
    dex_src = item.get("dex") or {}
    price_tasks.append(_resolve_price(cex_src))
    price_tasks.append(_resolve_price(dex_src))
  prices = await asyncio.gather(*price_tasks, return_exceptions=True)

  enriched_tickers: List[Dict[str, Any]] = []
  idx = 0
  for item in tickers:
    cex_price = prices[idx] if idx < len(prices) else None
    dex_price = prices[idx + 1] if idx + 1 < len(prices) else None
    idx += 2
    if isinstance(cex_price, Exception): cex_price = None
    if isinstance(dex_price, Exception): dex_price = None
    diff = None
    if isinstance(cex_price, (int, float)) and isinstance(dex_price, (int, float)):
      try:
        diff = dex_price - cex_price
        pct = (diff / cex_price) * 100 if cex_price else None
      except Exception:
        pct = None
    else:
      pct = None
    enriched_tickers.append({
      "symbol": item.get("symbol"),
      "chart_symbol": item.get("chart_symbol"),
      "cex": {
        **(item.get("cex") or {}),
        "price": cex_price,
      },
      "dex": {
        **(item.get("dex") or {}),
        "price": dex_price,
      },
      "diff": diff,
      "diff_pct": pct,
    })

  return {
    "cex": cex_list,
    "dex": dex_list,
    "tickers": enriched_tickers,
  }
