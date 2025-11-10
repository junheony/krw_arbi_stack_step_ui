import asyncio
import json
import time
from pathlib import Path
from typing import Callable, Dict, List, Any

DATA_FILE = Path("data/tge_watch.json")
DATA_FILE.parent.mkdir(parents=True, exist_ok=True)

DEFAULT_SAMPLE = [
  {
    "id": "SAMPLE-ALPHA",
    "symbol": "ALPHA",
    "source": "Binance Alpha",
    "network": "ETH",
    "contract_address": "0xSampleAlpha000000000000000000000000000000",
    "start_ts": 0,
    "url": "https://www.binance.com/en/launchpool",
    "note": "샘플 TGE 항목. data/tge_watch.json 을 수정하여 커스터마이즈 하세요."
  }
]

class TGEScanner:
  def __init__(self):
    self._latest: List[Dict[str, Any]] = []
    self._emitted: Dict[str, float] = {}
    self._last_sync: float = 0.0

  def _load_file(self) -> List[Dict[str, Any]]:
    if DATA_FILE.exists():
      try:
        data = json.loads(DATA_FILE.read_text())
        if isinstance(data, list):
          return data
      except Exception:
        pass
    DATA_FILE.write_text(json.dumps(DEFAULT_SAMPLE, ensure_ascii=False, indent=2))
    return list(DEFAULT_SAMPLE)

  def snapshot(self) -> Dict[str, Any]:
    return {
      "alerts": self._latest,
      "last_sync": self._last_sync,
    }

  async def run(self, on_alert: Callable[[Dict[str, Any]], asyncio.Future]):
    while True:
      data = self._load_file()
      self._latest = data
      self._last_sync = time.time()
      for item in data:
        item_id = item.get("id")
        if not item_id:
          continue
        emitted_ts = self._emitted.get(item_id, 0)
        if self._last_sync - emitted_ts > 3600:  # broadcast at most once per hour
          await on_alert({**item, "detected_ts": self._last_sync})
          self._emitted[item_id] = self._last_sync
      await asyncio.sleep(60)

scanner = TGEScanner()
