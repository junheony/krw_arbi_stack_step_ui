from dataclasses import dataclass, asdict
from typing import List, Dict, Optional
import math, time

@dataclass
class BridgeCand:
  name: str
  eta_min: float           # 예상 소요시간
  fee_usd: float           # 수수료
  trust: int               # 신뢰도(1~5)
  notes: str = ""
  rel: float = 0.9         # 가용성(0~1), 최근 장애 고려
  cap_usd: float = 1e9     # 단건 한도
  token_support: Optional[list] = None
  chain_support: Optional[list] = None

# 오프라인 기본 카탈로그 (API 없어도 동작)
CATALOG: Dict[str, BridgeCand] = {
  "LayerZero": BridgeCand("LayerZero", 8, 5.0, 5, "omni", rel=0.95, token_support=["USDT","USDC"], chain_support=["ETH","ARB","BASE","BSC","MATIC","SOL"]),
  "Wormhole":  BridgeCand("Wormhole", 8, 6.0, 4, "fast", rel=0.92, token_support=["USDT","USDC","ETH"], chain_support=["ETH","SOL","ARB","BASE"]),
  "Hyperlane": BridgeCand("Hyperlane", 10, 4.5, 4, "cheap", rel=0.90, token_support=["USDT","USDC"], chain_support=["ETH","ARB","BASE","MATIC"]),
  "Stargate":  BridgeCand("Stargate", 7,  6.5, 5, "liquidity", rel=0.96, token_support=["USDT","USDC","ETH"], chain_support=["ETH","ARB","BASE","BSC"]),
  "CEX_withdraw": BridgeCand("CEX_withdraw", 2, 2.0, 5, "centralized", rel=0.98, token_support=["USDT","USDC","ETH","BTC","SOL"], chain_support=["ETH","ARB","BASE","BSC","SOL","MATIC"]),
}

# 간단 점수화 (높을수록 우수)
def score(c: BridgeCand, gas_ok: bool, src: str, dst: str, token: str) -> float:
  # 토큰/체인 미지원 패널티
  pen = 0.0
  if c.token_support and token not in (c.token_support or []): pen -= 0.8
  if c.chain_support:
    if src not in c.chain_support: pen -= 0.5
    if dst not in c.chain_support: pen -= 0.5
  # 속도/수수료/신뢰/가용성
  s = (
    0.32 * (c.rel) +
    0.28 * (c.trust/5.0) +
    0.22 * (1.0 / (1.0 + c.eta_min/10.0)) +
    0.18 * (1.0 / (1.0 + c.fee_usd/6.0))
  ) + pen
  # 가스 부족 시 CEX_withdraw 가점
  if not gas_ok and c.name == "CEX_withdraw":
    s += 0.25
  # 동일체인 브릿지(예: ARB→ETH) 가점 미적용(특정 브릿지만)
  return round(max(s, 0.0), 4)

def suggest(src_chain: str, dst_chain: str, token: str, gas_ok=True):
  needs_bridge = src_chain != dst_chain
  details = []
  if not needs_bridge:
    details.append("동일 체인 간 이동으로 브릿지 불필요")
  elif src_chain == "SOL" and dst_chain == "SOL":
    needs_bridge = False
    details.append("솔라나 네트워크 내 이동은 CEX 출금 경로 권장")
  cands = []
  for name, cand in CATALOG.items():
    sc = score(cand, gas_ok, src_chain, dst_chain, token)
    c = asdict(cand); c["score"] = sc
    if cand.chain_support:
      c["supported_chains"] = cand.chain_support
    if cand.token_support:
      c["supported_tokens"] = cand.token_support
    cands.append(c)
  cands.sort(key=lambda x: x["score"], reverse=True)
  choice = cands[0]["name"] if cands else None
  return {
    "choice": choice,
    "candidates": cands,
    "needs_bridge": needs_bridge,
    "notes": details,
  }
