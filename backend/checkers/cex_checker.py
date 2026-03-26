"""
CEX 거래소 가용성 체커
각 거래소에서 토큰의 거래 가능 여부를 확인합니다.
"""
import asyncio
import logging
import time
from dataclasses import dataclass
from typing import Any, Dict, Optional

import httpx

logger = logging.getLogger(__name__)

# 캐시 (5분 TTL)
_cache: Dict[str, tuple] = {}  # {key: (data, timestamp)}
CACHE_TTL = 300  # 5 minutes


@dataclass
class CEXAvailability:
    available: bool
    pair: Optional[str] = None
    deposit_enabled: Optional[bool] = None
    withdraw_enabled: Optional[bool] = None
    futures_available: Optional[bool] = None
    network: Optional[str] = None

    def to_dict(self) -> Dict[str, Any]:
        return {
            "available": self.available,
            "pair": self.pair,
            "depositEnabled": self.deposit_enabled,
            "withdrawEnabled": self.withdraw_enabled,
            "futuresAvailable": self.futures_available,
            "network": self.network,
        }


def _get_cache(key: str) -> Optional[Any]:
    """캐시에서 데이터 가져오기"""
    if key in _cache:
        data, ts = _cache[key]
        if time.time() - ts < CACHE_TTL:
            return data
        del _cache[key]
    return None


def _set_cache(key: str, data: Any):
    """캐시에 데이터 저장"""
    _cache[key] = (data, time.time())


async def check_upbit(symbol: str) -> CEXAvailability:
    """업비트 가용성 체크"""
    cache_key = f"upbit:{symbol}"
    cached = _get_cache(cache_key)
    if cached:
        return cached

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get("https://api.upbit.com/v1/market/all")
            resp.raise_for_status()
            markets = resp.json()

            krw_pair = f"KRW-{symbol.upper()}"
            for market in markets:
                if market.get("market") == krw_pair:
                    result = CEXAvailability(
                        available=True,
                        pair=krw_pair,
                        deposit_enabled=True,  # API에서 확인 불가, 기본값
                        withdraw_enabled=True,
                    )
                    _set_cache(cache_key, result)
                    return result

    except Exception as e:
        logger.warning(f"Upbit check failed for {symbol}: {e}")

    result = CEXAvailability(available=False)
    _set_cache(cache_key, result)
    return result


async def check_bithumb(symbol: str) -> CEXAvailability:
    """빗썸 가용성 체크"""
    cache_key = f"bithumb:{symbol}"
    cached = _get_cache(cache_key)
    if cached:
        return cached

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(f"https://api.bithumb.com/public/ticker/{symbol.upper()}_KRW")
            resp.raise_for_status()
            data = resp.json()

            if data.get("status") == "0000":
                result = CEXAvailability(
                    available=True,
                    pair=f"{symbol.upper()}/KRW",
                )
                _set_cache(cache_key, result)
                return result

    except Exception as e:
        logger.warning(f"Bithumb check failed for {symbol}: {e}")

    result = CEXAvailability(available=False)
    _set_cache(cache_key, result)
    return result


async def check_binance(symbol: str) -> CEXAvailability:
    """바이낸스 가용성 체크 (현물 + 선물)"""
    cache_key = f"binance:{symbol}"
    cached = _get_cache(cache_key)
    if cached:
        return cached

    spot_available = False
    futures_available = False
    pair = None

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            # 현물 체크
            resp = await client.get("https://api.binance.com/api/v3/exchangeInfo")
            resp.raise_for_status()
            data = resp.json()

            usdt_pair = f"{symbol.upper()}USDT"
            for s in data.get("symbols", []):
                if s.get("symbol") == usdt_pair and s.get("status") == "TRADING":
                    spot_available = True
                    pair = usdt_pair
                    break

            # 선물 체크
            try:
                futures_resp = await client.get(
                    "https://fapi.binance.com/fapi/v1/exchangeInfo"
                )
                futures_resp.raise_for_status()
                futures_data = futures_resp.json()

                for s in futures_data.get("symbols", []):
                    if s.get("symbol") == usdt_pair and s.get("status") == "TRADING":
                        futures_available = True
                        break
            except Exception:
                pass  # 선물 API 실패해도 현물 결과는 유지

    except Exception as e:
        logger.warning(f"Binance check failed for {symbol}: {e}")

    result = CEXAvailability(
        available=spot_available,
        pair=pair,
        futures_available=futures_available,
    )
    _set_cache(cache_key, result)
    return result


async def check_bybit(symbol: str) -> CEXAvailability:
    """바이비트 가용성 체크 (현물 + 선물)"""
    cache_key = f"bybit:{symbol}"
    cached = _get_cache(cache_key)
    if cached:
        return cached

    spot_available = False
    futures_available = False
    pair = None

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            # 현물 체크
            resp = await client.get(
                "https://api.bybit.com/v5/market/instruments-info",
                params={"category": "spot", "symbol": f"{symbol.upper()}USDT"}
            )
            resp.raise_for_status()
            data = resp.json()

            if data.get("result", {}).get("list"):
                spot_available = True
                pair = f"{symbol.upper()}USDT"

            # 선물(USDT Perp) 체크
            futures_resp = await client.get(
                "https://api.bybit.com/v5/market/instruments-info",
                params={"category": "linear", "symbol": f"{symbol.upper()}USDT"}
            )
            futures_resp.raise_for_status()
            futures_data = futures_resp.json()

            if futures_data.get("result", {}).get("list"):
                futures_available = True

    except Exception as e:
        logger.warning(f"Bybit check failed for {symbol}: {e}")

    result = CEXAvailability(
        available=spot_available,
        pair=pair,
        futures_available=futures_available,
    )
    _set_cache(cache_key, result)
    return result


async def check_coinbase(symbol: str) -> CEXAvailability:
    """코인베이스 가용성 체크"""
    cache_key = f"coinbase:{symbol}"
    cached = _get_cache(cache_key)
    if cached:
        return cached

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(
                f"https://api.exchange.coinbase.com/products/{symbol.upper()}-USD"
            )
            if resp.status_code == 200:
                data = resp.json()
                if data.get("status") == "online":
                    result = CEXAvailability(
                        available=True,
                        pair=f"{symbol.upper()}-USD",
                    )
                    _set_cache(cache_key, result)
                    return result

    except Exception as e:
        logger.warning(f"Coinbase check failed for {symbol}: {e}")

    result = CEXAvailability(available=False)
    _set_cache(cache_key, result)
    return result


async def check_cex_availability(symbol: str) -> Dict[str, Dict[str, Any]]:
    """모든 CEX 가용성 체크 (병렬 실행)"""
    results = await asyncio.gather(
        check_upbit(symbol),
        check_bithumb(symbol),
        check_binance(symbol),
        check_bybit(symbol),
        check_coinbase(symbol),
        return_exceptions=True,
    )

    exchange_names = ["upbit", "bithumb", "binance", "bybit", "coinbase"]

    output = {}
    for name, result in zip(exchange_names, results):
        if isinstance(result, Exception):
            output[name] = CEXAvailability(available=False).to_dict()
        else:
            output[name] = result.to_dict()

    return output
