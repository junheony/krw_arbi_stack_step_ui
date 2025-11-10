import json
import time
from pathlib import Path
from typing import List, Dict, Any

DATA_FILE = Path("data/history.json")
DATA_FILE.parent.mkdir(parents=True, exist_ok=True)

def _load() -> List[Dict[str, Any]]:
  if DATA_FILE.exists():
    try:
      return json.loads(DATA_FILE.read_text())
    except Exception:
      return []
  return []

def _save(rows: List[Dict[str, Any]]):
  DATA_FILE.write_text(json.dumps(rows[-200:], ensure_ascii=False, indent=2))

def add_event(event_type: str, payload: Dict[str, Any]):
  rows = _load()
  rows.append({
    "type": event_type,
    "payload": payload,
    "ts": time.time(),
  })
  _save(rows)

def recent(limit: int = 30) -> List[Dict[str, Any]]:
  rows = _load()
  return list(reversed(rows[-limit:]))
