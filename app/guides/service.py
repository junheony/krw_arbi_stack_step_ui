import os
import yaml
from typing import Any, Dict

GUIDES_YAML = os.environ.get('GUIDES_YAML', './config/exchange_guides.yaml')

def load_guides() -> Dict[str, Any]:
  try:
    data = yaml.safe_load(open(GUIDES_YAML, 'r', encoding='utf-8')) or {}
  except Exception:
    data = {}
  # ensure defaults
  return {
    'dex_order': data.get('dex_order', {}),
    'upbit_deposit': data.get('upbit_deposit', {}),
    'sell_guide': data.get('sell_guide', {}),
    'travel_rule': data.get('travel_rule', {}),
    'listing_reviews': data.get('listing_reviews', {}),
  }
