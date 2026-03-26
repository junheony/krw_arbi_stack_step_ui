from __future__ import annotations

from typing import Any, Dict, List, Tuple

from .case_library import load_cases


NETWORK_META = {
  'ETH': {'speed': 'medium', 'bridge_needed': True, 'notes': ['네이티브 ERC20 미지원 시 브릿지 필요 가능성']},
  'SOL': {'speed': 'fast', 'bridge_needed': False, 'notes': ['솔라나 지갑 입출금 빠름', 'Jupiter/Raydium 활용 권장']},
  'ARB': {'speed': 'fast', 'bridge_needed': True, 'notes': ['중간 브릿지 비용 낮음']},
  'BASE': {'speed': 'fast', 'bridge_needed': True, 'notes': ['Coinbase 계열, 브릿지 수요 낮음']},
  'BSC': {'speed': 'fast', 'bridge_needed': False, 'notes': ['CEX 출금 빠름']},
  'MATIC': {'speed': 'medium', 'bridge_needed': True, 'notes': ['폴리곤 PoS, 브릿지 필요시 지연 존재']},
}

BRIDGE_TRUE_HINTS = ['layerzero', 'stargate', 'wormhole', 'bridge', '브릿지', '환승']
BRIDGE_FALSE_HINTS = ['브릿지 필요없', '브릿지 필요 없', '브릿지 x', '브릿지 안', 'bridge x', 'bridge 필요 없']


def _choose_network(f):
  if f.networks:
    return f.networks[0]
  if f.dex_candidates:
    return f.dex_candidates[0].get('network', 'ETH')
  return 'ETH'


def _case_score(f, case: Dict[str, Any]) -> float:
  score = 0.0
  symbol = (f.symbol or "").upper()
  if symbol and symbol == case.get('symbol'):
    score += 100.0
  markets = {m.upper() for m in (f.markets or [])}
  exchanges = set(case.get('exchanges') or [])
  score += len(markets & exchanges) * 7
  networks = set(f.networks or [])
  score += len(networks & set(case.get('networks') or [])) * 9
  if f.tge_signals:
    risk_text = (case.get('sections', {}).get('risk') or "").lower()
    strategy_text = (case.get('sections', {}).get('strategy') or "").lower()
    if 'tge' in risk_text or 'tge' in strategy_text or '에어드랍' in risk_text:
      score += 5
  if not symbol and (case.get('sections') or {}).get('strategy'):
    score += 1
  return score


def _case_summary(case: Dict[str, Any]) -> Dict[str, Any]:
  sections = case.get('sections', {})
  return {
    'title': case.get('title'),
    'symbol': case.get('symbol'),
    'created': case.get('created'),
    'source': case.get('source'),
    'exchanges': case.get('exchanges'),
    'networks': case.get('networks'),
    'sections': {k: v for k, v in sections.items() if v},
  }


def _match_cases(f, limit: int = 3) -> List[Dict[str, Any]]:
  scored: List[Tuple[float, Dict[str, Any]]] = []
  for case in load_cases():
    score = _case_score(f, case)
    if score <= 0 and not ((f.symbol or '').upper() == case.get('symbol')):
      continue
    scored.append((score, case))
  scored.sort(key=lambda item: item[0], reverse=True)
  matches = []
  for score, case in scored[:limit]:
    summary = _case_summary(case)
    summary['score'] = score
    matches.append(summary)
  return matches


def _infer_bridge_hint(text: str | None) -> Dict[str, Any] | None:
  if not text:
    return None
  lower = text.lower()
  if any(token in lower for token in BRIDGE_FALSE_HINTS):
    return {'needs_bridge': False, 'note': text[:240]}
  if any(token in lower for token in BRIDGE_TRUE_HINTS):
    return {'needs_bridge': True, 'note': text[:240]}
  return None


def _apply_case_inference(pred: Dict[str, Any], matches: List[Dict[str, Any]]):
  if not matches:
    return
  summary_notes = pred.setdefault('summary', {}).setdefault('notes', [])
  for match in matches:
    label = match.get('title')
    if label and f"회고 참고: {label}" not in summary_notes:
      summary_notes.append(f"회고 참고: {label}")
    bridge_text = match.get('sections', {}).get('bridge')
    hint = _infer_bridge_hint(bridge_text)
    if hint:
      pred.setdefault('bridge', {})['needs_bridge'] = hint['needs_bridge']
      notes = pred.setdefault('bridge', {}).setdefault('notes', [])
      if hint['note'] not in notes:
        notes.append(hint['note'])


def predict(f):
  network = _choose_network(f)
  meta = NETWORK_META.get(network, {'speed': 'unknown', 'bridge_needed': True, 'notes': []})
  has_dex = bool(f.dex_candidates or f.dex_mentions)
  has_tge = bool(f.tge_signals)
  if has_tge:
    route = 'TGE_PREBUY'
  elif has_dex and 'KRW' in f.markets:
    route = 'DEX_PREBUY'
  else:
    route = 'CEX_TO_CEX'
  ladder = {
    'levels': 5,
    'step_ticks': 1,
    'scout_ratio': 0.03,
    'base': (f.min_sell_ref_price + 1 if f.min_sell_ref_price else None)
  }
  bridge = {
    'needs_bridge': meta.get('bridge_needed', True),
    'preferred_network': network,
    'candidates': [{'name': 'CEX_withdraw', 'eta_ms': 120000, 'fee': 2.0}],
    'time_budget_ms': 900000,
    'notes': meta.get('notes', [])
  }
  dex_ops = [
    {'name': c.get('name'), 'network': c.get('network'), 'url': c.get('url')}
    for c in (f.dex_candidates or [])
  ]
  summary = {
    'network': network,
    'speed': meta.get('speed', 'unknown'),
    'has_dex': has_dex,
    'has_tge': has_tge,
    'dex_candidates': dex_ops,
    'tge_terms': f.tge_signals,
    'notes': list(f.notes or []),
  }
  prediction = {
    'route': route,
    'network': network,
    'ladder': ladder,
    'tr': {'threshold_krw': 1000000},
    'bridge': bridge,
    'score': 0.9,
    'summary': summary,
  }
  matches = _match_cases(f)
  if matches:
    prediction['cases'] = matches
    prediction['summary']['case_matches'] = [m.get('title') for m in matches if m.get('title')]
    _apply_case_inference(prediction, matches)
  return prediction


def patch_configs(symbol, pred, pipeline_path='config/pipeline.yaml', settings_path='config/settings.yaml'):
  import os
  import yaml

  # 파이프라인 설정 로드 (없으면 기본값)
  try:
    with open(pipeline_path, 'r', encoding='utf-8') as f:
      p = yaml.safe_load(f) or {}
  except FileNotFoundError:
    p = {'symbol': symbol, 'route': 'CEX_TO_CEX'}
  except Exception:
    p = {}

  # 설정 업데이트
  p['symbol'] = symbol
  p['route'] = pred['route']
  p['bridge'] = pred['bridge']
  p['summary'] = pred.get('summary', {})

  s = {'dry_run': True, 'general': {'market': f'KRW-{symbol}'}}

  # 설정 파일 저장 (디렉토리 생성 포함)
  os.makedirs(os.path.dirname(pipeline_path) or '.', exist_ok=True)
  with open(pipeline_path, 'w', encoding='utf-8') as f:
    yaml.safe_dump(p, f, allow_unicode=True)
  with open(settings_path, 'w', encoding='utf-8') as f:
    yaml.safe_dump(s, f, allow_unicode=True)

  return p, s
