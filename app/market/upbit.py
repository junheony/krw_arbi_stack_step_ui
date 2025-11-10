import httpx
from typing import List, Dict, Any

UPBIT_ORDERBOOK_URL = "https://api.upbit.com/v1/orderbook"

async def fetch_orderbook(market: str, depth: int = 15) -> Dict[str, Any]:
  """Fetch orderbook snapshot from Upbit public API."""
  params = {"markets": market}
  async with httpx.AsyncClient(timeout=5.0) as client:
    resp = await client.get(UPBIT_ORDERBOOK_URL, params=params)
    resp.raise_for_status()
    data = resp.json()
    if not data:
      return {"market": market, "units": []}
    entry = data[0]
    units: List[Dict[str, Any]] = entry.get("orderbook_units", [])[:depth]
    return {
      "market": entry.get("market", market),
      "timestamp": entry.get("timestamp"),
      "total_ask_size": entry.get("total_ask_size"),
      "total_bid_size": entry.get("total_bid_size"),
      "units": [
        {
          "ask_price": u.get("ask_price"),
          "bid_price": u.get("bid_price"),
          "ask_size": u.get("ask_size"),
          "bid_size": u.get("bid_size"),
        }
        for u in units
      ],
    }
