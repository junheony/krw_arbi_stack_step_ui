"""
토큰 분석기
CEX/DEX 가용성, TGE 감지, 공급량 정보 등을 종합하여 토큰을 분석합니다.
"""
import asyncio
import logging
from dataclasses import dataclass, asdict
from typing import Any, Dict, List, Optional

from .checkers.cex_checker import check_cex_availability
from .checkers.dex_checker import check_dex_liquidity

logger = logging.getLogger(__name__)


@dataclass
class TokenAnalysisResult:
    symbol: str
    name: Optional[str] = None
    cex: Dict[str, Any] = None
    dex: Dict[str, Any] = None
    tge: Optional[Dict[str, Any]] = None
    supply: Optional[Dict[str, Any]] = None
    risk_score: int = 50
    risk_factors: List[str] = None
    recommended_route: str = "CEX_TO_CEX"

    def __post_init__(self):
        if self.cex is None:
            self.cex = {}
        if self.dex is None:
            self.dex = {}
        if self.risk_factors is None:
            self.risk_factors = []

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


def _calculate_risk_score(
    cex: Dict[str, Any],
    dex: Dict[str, Any],
    tge: Optional[Dict[str, Any]],
    supply: Optional[Dict[str, Any]],
) -> tuple:
    """리스크 점수 계산 (0-100, 낮을수록 안전)"""
    score = 50  # 기본 점수
    factors = []

    # CEX 가용성 체크
    cex_available_count = sum(1 for v in cex.values() if v and v.get("available"))
    if cex_available_count == 0:
        score += 30
        factors.append("어떤 주요 CEX에도 상장되어 있지 않음")
    elif cex_available_count == 1:
        score += 15
        factors.append("단일 CEX에만 상장됨")
    else:
        score -= 10 * min(cex_available_count, 3)

    # 선물 가용성
    has_futures = any(v and v.get("futuresAvailable") for v in cex.values())
    if has_futures:
        score -= 10  # 선물 있으면 헤지 가능
    else:
        factors.append("선물 거래 불가 (헤지 어려움)")

    # DEX 유동성 체크
    dex_available_count = sum(1 for v in dex.values() if v is not None)
    if dex_available_count == 0:
        score += 20
        factors.append("DEX 유동성 없음")
    else:
        # 총 유동성 계산
        total_liquidity = sum(
            v.get("liquidity", 0) for v in dex.values() if v
        )
        if total_liquidity < 10000:
            score += 15
            factors.append(f"DEX 유동성 낮음 (${total_liquidity:,.0f})")
        elif total_liquidity < 100000:
            score += 5
        else:
            score -= 10

    # TGE 위험
    if tge and tge.get("active"):
        score += 15
        factors.append("TGE 진행 중 (가격 변동성 높음)")

    # 공급량 위험
    if supply:
        ratio = supply.get("circulatingRatio", 1)
        if ratio < 0.3:
            score += 20
            factors.append(f"유통 비율 낮음 ({ratio*100:.1f}%)")
        elif ratio < 0.5:
            score += 10

    # 범위 제한
    score = max(0, min(100, score))

    return score, factors


def _determine_route(
    cex: Dict[str, Any],
    dex: Dict[str, Any],
    tge: Optional[Dict[str, Any]],
) -> str:
    """최적 경로 결정"""
    # TGE 진행 중이면 TGE 선매수
    if tge and tge.get("active"):
        return "TGE_PREBUY"

    # DEX 유동성 있고 업비트/빗썸 상장 예정이면 DEX 선매수
    has_dex = any(v is not None for v in dex.values())
    upbit_available = cex.get("upbit", {}).get("available", False)
    bithumb_available = cex.get("bithumb", {}).get("available", False)

    if has_dex and not upbit_available and not bithumb_available:
        return "DEX_PREBUY"

    # 선물 가능하면 헤지 경로
    has_futures = any(v and v.get("futuresAvailable") for v in cex.values())
    if has_futures:
        return "FUTURES_HEDGE"

    # 기본: CEX 간 차익
    return "CEX_TO_CEX"


async def analyze_token(symbol: str) -> TokenAnalysisResult:
    """토큰 종합 분석"""
    symbol = symbol.upper()

    # 병렬로 CEX, DEX 체크
    cex_task = check_cex_availability(symbol)
    dex_task = check_dex_liquidity(symbol)

    cex_result, dex_result = await asyncio.gather(cex_task, dex_task)

    # TGE 감지 (간단한 버전 - 실제로는 더 복잡한 로직 필요)
    tge_info = None  # TODO: TGE 감지 로직 추가

    # 공급량 정보 (간단한 버전)
    supply_info = None  # TODO: CoinGecko/CMC API 연동

    # 리스크 점수 계산
    risk_score, risk_factors = _calculate_risk_score(
        cex_result, dex_result, tge_info, supply_info
    )

    # 추천 경로 결정
    recommended_route = _determine_route(cex_result, dex_result, tge_info)

    return TokenAnalysisResult(
        symbol=symbol,
        cex=cex_result,
        dex=dex_result,
        tge=tge_info,
        supply=supply_info,
        risk_score=risk_score,
        risk_factors=risk_factors,
        recommended_route=recommended_route,
    )


async def get_token_analysis(symbol: str) -> Dict[str, Any]:
    """API용 토큰 분석"""
    result = await analyze_token(symbol)
    return result.to_dict()
