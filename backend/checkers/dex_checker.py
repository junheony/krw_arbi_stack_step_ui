"""
DEX 유동성 체커
Jupiter, Uniswap, PancakeSwap 등의 DEX 유동성을 확인합니다.
"""
import asyncio
import logging
import time
from dataclasses import dataclass
from typing import Any, Dict, Optional

import httpx

logger = logging.getLogger(__name__)

# 캐시 (2분 TTL)
_cache: Dict[str, tuple] = {}
CACHE_TTL = 120


@dataclass
class DEXLiquidity:
    liquidity: float  # USD
    slippage_1k: Optional[float] = None  # % slippage for $1000 trade
    network: str = "ETH"
    pool_address: Optional[str] = None
    dex_name: Optional[str] = None

    def to_dict(self) -> Dict[str, Any]:
        return {
            "liquidity": self.liquidity,
            "slippage1k": self.slippage_1k,
            "network": self.network,
            "poolAddress": self.pool_address,
            "dexName": self.dex_name,
        }


def _get_cache(key: str) -> Optional[Any]:
    if key in _cache:
        data, ts = _cache[key]
        if time.time() - ts < CACHE_TTL:
            return data
        del _cache[key]
    return None


def _set_cache(key: str, data: Any):
    _cache[key] = (data, time.time())


# 알려진 토큰 주소 (일부)
KNOWN_TOKENS = {
    "SOL": {
        "SOL": "So11111111111111111111111111111111111111112",
        "USDC": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    },
    "ETH": {
        "USDC": "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
        "USDT": "0xdAC17F958D2ee523a2206206994597C13D831ec7",
        "WETH": "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
    },
    "BSC": {
        "USDT": "0x55d398326f99059fF775485246999027B3197955",
        "WBNB": "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c",
    },
}


async def check_dexscreener(symbol: str, chain: str = "solana") -> Optional[DEXLiquidity]:
    """DexScreener API로 DEX 유동성 체크 (여러 체인/DEX 지원)"""
    cache_key = f"dexscreener:{chain}:{symbol}"
    cached = _get_cache(cache_key)
    if cached:
        return cached

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            # DexScreener 검색 API
            resp = await client.get(
                f"https://api.dexscreener.com/latest/dex/search?q={symbol}",
                headers={"Accept": "application/json"}
            )
            resp.raise_for_status()
            data = resp.json()

            pairs = data.get("pairs", [])

            # 체인별로 필터링하고 유동성이 가장 높은 풀 찾기
            chain_map = {
                "solana": "SOL",
                "ethereum": "ETH",
                "bsc": "BSC",
            }

            best_pair = None
            best_liquidity = 0

            for pair in pairs:
                if pair.get("chainId") == chain:
                    base_symbol = pair.get("baseToken", {}).get("symbol", "").upper()
                    if base_symbol == symbol.upper():
                        liquidity = float(pair.get("liquidity", {}).get("usd", 0) or 0)
                        if liquidity > best_liquidity:
                            best_liquidity = liquidity
                            best_pair = pair

            if best_pair and best_liquidity > 1000:
                result = DEXLiquidity(
                    liquidity=best_liquidity,
                    slippage_1k=float(best_pair.get("priceImpact", {}).get("m5", 0) or 0),
                    network=chain_map.get(chain, chain.upper()),
                    pool_address=best_pair.get("pairAddress"),
                    dex_name=best_pair.get("dexId", "Unknown").replace("_", " ").title(),
                )
                _set_cache(cache_key, result)
                return result

    except Exception as e:
        logger.warning(f"DexScreener check failed for {symbol} on {chain}: {e}")

    return None


async def check_jupiter(symbol: str, token_address: Optional[str] = None) -> Optional[DEXLiquidity]:
    """Jupiter (Solana) 유동성 체크"""
    cache_key = f"jupiter:{symbol}"
    cached = _get_cache(cache_key)
    if cached:
        return cached

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            # Jupiter Token API (새 엔드포인트)
            if not token_address:
                search_resp = await client.get(
                    "https://tokens.jup.ag/tokens?tags=verified",
                    headers={"Accept": "application/json"}
                )
                if search_resp.status_code == 200:
                    tokens = search_resp.json()
                    for token in tokens:
                        if token.get("symbol", "").upper() == symbol.upper():
                            token_address = token.get("address")
                            break

            if not token_address:
                # DexScreener 폴백
                return await check_dexscreener(symbol, "solana")

            # Quote 요청으로 유동성 확인
            usdc_address = KNOWN_TOKENS["SOL"]["USDC"]
            quote_resp = await client.get(
                "https://quote-api.jup.ag/v6/quote",
                params={
                    "inputMint": usdc_address,
                    "outputMint": token_address,
                    "amount": "1000000000",  # 1000 USDC (6 decimals)
                    "slippageBps": 100,  # 1%
                },
                headers={"Accept": "application/json"}
            )

            if quote_resp.status_code == 200:
                quote_data = quote_resp.json()
                out_amount = float(quote_data.get("outAmount", 0))

                if out_amount > 0:
                    price_impact = float(quote_data.get("priceImpactPct", 0))

                    result = DEXLiquidity(
                        liquidity=100000,  # Jupiter는 정확한 유동성 제공 안함, 추정값
                        slippage_1k=price_impact,
                        network="SOL",
                        dex_name="Jupiter",
                    )
                    _set_cache(cache_key, result)
                    return result

    except Exception as e:
        logger.warning(f"Jupiter check failed for {symbol}: {e}")
        # DexScreener 폴백
        return await check_dexscreener(symbol, "solana")

    return None


async def check_uniswap_v3(symbol: str, token_address: Optional[str] = None) -> Optional[DEXLiquidity]:
    """Uniswap V3 (Ethereum) 유동성 체크 - DexScreener 사용"""
    cache_key = f"uniswap:{symbol}"
    cached = _get_cache(cache_key)
    if cached:
        return cached

    # DexScreener를 통해 이더리움 유동성 조회 (The Graph API 키 불필요)
    result = await check_dexscreener(symbol, "ethereum")
    if result:
        _set_cache(cache_key, result)
    return result


async def check_pancakeswap(symbol: str, token_address: Optional[str] = None) -> Optional[DEXLiquidity]:
    """PancakeSwap (BSC) 유동성 체크 - DexScreener 사용"""
    cache_key = f"pancakeswap:{symbol}"
    cached = _get_cache(cache_key)
    if cached:
        return cached

    # DexScreener를 통해 BSC 유동성 조회 (deprecated API 대체)
    result = await check_dexscreener(symbol, "bsc")
    if result:
        _set_cache(cache_key, result)
    return result


async def check_raydium(symbol: str, token_address: Optional[str] = None) -> Optional[DEXLiquidity]:
    """Raydium (Solana) 유동성 체크"""
    cache_key = f"raydium:{symbol}"
    cached = _get_cache(cache_key)
    if cached:
        return cached

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                "https://api.raydium.io/v2/main/pairs",
            )
            resp.raise_for_status()
            pairs = resp.json()

            for pair in pairs:
                pair_name = pair.get("name", "")
                if symbol.upper() in pair_name.upper():
                    liquidity = float(pair.get("liquidity", 0))

                    if liquidity > 1000:
                        result = DEXLiquidity(
                            liquidity=liquidity,
                            network="SOL",
                            pool_address=pair.get("ammId"),
                            dex_name="Raydium",
                        )
                        _set_cache(cache_key, result)
                        return result

    except Exception as e:
        logger.warning(f"Raydium check failed for {symbol}: {e}")

    return None


async def check_dex_liquidity(symbol: str) -> Dict[str, Optional[Dict[str, Any]]]:
    """모든 DEX 유동성 체크 (병렬 실행)"""
    results = await asyncio.gather(
        check_jupiter(symbol),
        check_uniswap_v3(symbol),
        check_pancakeswap(symbol),
        check_raydium(symbol),
        return_exceptions=True,
    )

    dex_names = ["jupiter", "uniswap", "pancakeswap", "raydium"]

    output = {}
    for name, result in zip(dex_names, results):
        if isinstance(result, Exception):
            output[name] = None
        elif result:
            output[name] = result.to_dict()
        else:
            output[name] = None

    return output
