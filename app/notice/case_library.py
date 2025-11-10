from __future__ import annotations

import os
import re
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List


DEFAULT_CASE_DIRS = [
  os.environ.get("CASE_NOTES_PATH"),
  "/Users/max/Documents/Obsidian Vault/복기",
  "./data/listing_cases",
]


CASE_SECTION_KEYS = {
  "bridge": ["브릿지", "Bridge"],
  "timeline": ["타임라인", "Timeline"],
  "strategy": ["가능 전략", "가능전략", "Strategy"],
  "risk": ["당시 리스크", "리스크", "단상", "Risks", "Reflection"],
}

EXCHANGE_KEYWORDS = {
  "UPBIT": ["업비트", "Upbit"],
  "BITHUMB": ["빗썸", "Bithumb"],
  "BINANCE": ["바이낸스", "Binance"],
  "BYBIT": ["바이비트", "Bybit"],
  "MEXC": ["MEXC"],
  "GATE": ["Gate"],
  "OKX": ["OKX"],
}

NETWORK_KEYWORDS = {
  "SOL": ["솔라나", "Solana"],
  "ETH": ["이더리움", "Ethereum", "ETH"],
  "BASE": ["Base"],
  "BSC": ["BSC", "BNB", "Binance Smart Chain"],
  "ARB": ["Arbitrum"],
  "POLYGON": ["Polygon", "MATIC"],
  "LINEA": ["Linea"],
  "APTOS": ["Aptos"],
}


def _candidate_dirs() -> List[Path]:
  out: List[Path] = []
  for raw in DEFAULT_CASE_DIRS:
    if not raw:
      continue
    path = Path(raw).expanduser()
    if path.exists() and path.is_dir():
      out.append(path)
  return out


def _read_front_matter(text: str) -> Dict[str, Any]:
  meta: Dict[str, Any] = {}
  if text.startswith("---") and "---" in text[3:]:
    _, raw, _ = text.split("---", 2)
    for line in raw.strip().splitlines():
      if ":" not in line:
        continue
      k, v = line.split(":", 1)
      meta[k.strip()] = v.strip().strip('"')
  return meta


def _split_sections(text: str) -> Dict[str, str]:
  sections: Dict[str, str] = {}
  body = text
  if text.startswith("---") and "---" in text[3:]:
    _, _, body = text.split("---", 2)
  current = "intro"
  buf: List[str] = []
  for line in body.splitlines():
    if line.startswith("!["):
      continue
    m = re.match(r"^(#+)\s*(.*)$", line)
    if m:
      if buf:
        sections[current] = "\n".join(buf).strip()
      current = m.group(2).strip() or current
      buf = []
    else:
      buf.append(line)
  if buf:
    sections[current] = "\n".join(buf).strip()
  return sections


def _extract_symbol(title: str, fallback: str) -> str:
  if not title:
    return fallback
  m = re.search(r"\$([A-Z0-9]+)", title.upper())
  if m:
    return m.group(1)
  m = re.search(r"([A-Z0-9]{2,})", title.upper())
  if m:
    return m.group(1)
  return fallback.upper()


def _detect_keywords(text: str, keyword_map: Dict[str, List[str]]) -> List[str]:
  found: List[str] = []
  lowered = text.lower()
  for key, variants in keyword_map.items():
    for variant in variants:
      if variant.lower() in lowered:
        found.append(key)
        break
  return found


def _normalise_whitespace(text: str) -> str:
  lines = [ln.strip("- ").strip() for ln in text.splitlines()]
  lines = [ln for ln in lines if ln]
  return " ".join(lines)


def _summarise_sections(sections: Dict[str, str]) -> Dict[str, str]:
  summary: Dict[str, str] = {}
  for key, aliases in CASE_SECTION_KEYS.items():
    for alias in aliases:
      for section_name, content in sections.items():
        if alias.lower() in section_name.lower():
          summary[key] = _normalise_whitespace(content)
          break
      if key in summary:
        break
  return summary


def _case_from_path(path: Path) -> Dict[str, Any]:
  text = path.read_text(encoding="utf-8")
  meta = _read_front_matter(text)
  sections = _split_sections(text)
  note_text = "\n".join(sections.values())
  symbol = _extract_symbol(meta.get("title") or path.stem, path.stem)
  exchanges = sorted(set(_detect_keywords(note_text, EXCHANGE_KEYWORDS)))
  networks = sorted(set(_detect_keywords(note_text, NETWORK_KEYWORDS)))
  summary = _summarise_sections(sections)
  return {
    "id": path.stem,
    "file": str(path),
    "title": meta.get("title") or path.stem,
    "symbol": symbol,
    "created": meta.get("created"),
    "source": meta.get("source"),
    "tags": meta.get("tags", "").split(",") if meta.get("tags") else [],
    "exchanges": exchanges,
    "networks": networks,
    "sections": summary,
    "raw_sections": sections,
  }


@lru_cache()
def load_cases() -> List[Dict[str, Any]]:
  cases: List[Dict[str, Any]] = []
  for directory in _candidate_dirs():
    for path in sorted(directory.glob("*.md")):
      try:
        cases.append(_case_from_path(path))
      except Exception:
        continue
    if cases:
      break
  return cases


def find_cases(symbol: str | None = None) -> List[Dict[str, Any]]:
  symbol = (symbol or "").upper()
  cases = load_cases()
  if not symbol:
    return cases
  return [c for c in cases if c.get("symbol") == symbol]
