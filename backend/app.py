"""
KRW Arbitrage Stack - FastAPI Backend Server

Main API server providing endpoints for:
- Exchange notice prediction
- Bridge selection and routing
- Real-time market monitoring
- Portfolio management
- TGE detection and alerting
"""

import os
import yaml
import time
import json
import asyncio
from typing import List, Optional

from fastapi import FastAPI, HTTPException, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from app.notice.upbit_parser_ext import fetch_and_parse as upbit_fetch
from app.notice.predictor import predict, patch_configs
from app.case_ingest import parse_case, apply_to_configs
from app.bridge.suggester import suggest as bridge_suggest
from app.history.store import add_event as add_history, recent as recent_history
from app.tge.scanner import scanner as tge_scanner
from app.market.upbit import fetch_orderbook
from app.portfolio.monitor import get_overview as portfolio_overview
from app.guides.service import load_guides
from app.monitor.data_sources import (
    fetch_upbit_notice_analysis,
    cmc_lookup_id,
    cmc_fetch_market_pairs,
    summarise_premiums,
)

# Configuration paths
PIPELINE_YAML = os.environ.get('PIPELINE_YAML', './config/pipeline.yaml')
SETTINGS_YAML = os.environ.get('SETTINGS_YAML', './config/settings.yaml')

# Initialize FastAPI app
app = FastAPI(
    title='KRW Arbitrage Stack API',
    description='Backend API for Korean Won cryptocurrency arbitrage trading',
    version='1.0.0'
)

# CORS middleware configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],  # In production, specify allowed origins
    allow_methods=['*'],
    allow_headers=['*'],
    allow_credentials=True
)

# Request models
class PredictReq(BaseModel):
    """Request model for notice prediction endpoint"""
    symbol: str
    upstream_url: str
    prefer: Optional[str] = 'UPBIT'


class CaseReq(BaseModel):
    """Request model for case ingestion endpoint"""
    title: str
    content: str


class BridgeReq(BaseModel):
    """Request model for bridge suggestion endpoint"""
    src_chain: str
    dst_chain: str
    token: str = 'USDT'
    gas_ok: bool = True


class BridgeModeReq(BaseModel):
    """Request model for bridge mode configuration"""
    mode: str
    name: Optional[str] = None


class StartReq(BaseModel):
    """Request model for starting execution"""
    dry_run: bool = True


class MonitorReq(BaseModel):
    """Request model for market monitoring"""
    notice_url: str
    cmc_slug: Optional[str] = None
    cmc_id: Optional[int] = None
    reference_quote: Optional[str] = "USDT"
    market_limit: int = 60


# Application state
class AppState:
    """Global application state container"""
    # Execution state
    running: bool = False
    last_action: str = "boot"
    last_ts: float = 0.0
    step: str = "WATCH"

    # Bridge state
    bridge_mode: str = "auto"
    bridge_choice: Optional[str] = None
    bridge_last: List = []
    bridge_meta: dict = {'needs_bridge': True, 'notes': []}

    # WebSocket clients
    ws_clients: List[WebSocket] = []

    # Gas prices (Gwei)
    gas_prices: dict = {
        'ETH': 25.0,
        'ARB': 0.1,
        'BASE': 0.1,
        'BSC': 3.0
    }

    # TGE scanner state
    tge_snapshot: dict = {'alerts': [], 'last_sync': 0.0}


S = AppState()


# Helper functions
async def _mark(action: str, step: Optional[str] = None) -> None:
    """
    Mark execution progress and broadcast state update

    Args:
        action: Action name/description
        step: Optional execution step (WATCH, PREPO, BRIDGE, etc.)
    """
    S.last_action = action
    S.last_ts = time.time()
    if step:
        S.step = step
    # Broadcast state change via WebSocket
    await broadcast_ws('status_update', await status())


# API Endpoints
@app.get('/api/status')
async def status():
    """Get current application status and configuration"""
    # Load settings
    settings = {}
    if os.path.exists(SETTINGS_YAML):
        with open(SETTINGS_YAML, 'r', encoding='utf-8') as f:
            settings = yaml.safe_load(f) or {}
    else:
        settings = {'dry_run': True, 'general': {'market': 'KRW-XXXX'}}

    # Load pipeline config
    pipeline = {}
    if os.path.exists(PIPELINE_YAML):
        with open(PIPELINE_YAML, 'r', encoding='utf-8') as f:
            pipeline = yaml.safe_load(f) or {}
    else:
        pipeline = {'route': 'CEX_TO_CEX', 'symbol': 'FF'}

    return {
        'running': S.running,
        'dry_run': settings.get('dry_run', True),
        'market': settings.get('general', {}).get('market', 'KRW-XXXX'),
        'route': pipeline.get('route'),
        'symbol': pipeline.get('symbol'),
        'last_action': S.last_action,
        'last_ts': S.last_ts,
        'step': S.step,
        'bridge': {
            'mode': S.bridge_mode,
            'selected': S.bridge_choice
        }
    }

@app.post('/api/notice/predict')
async def notice_predict(req: PredictReq):
    """
    Analyze exchange listing notice and predict optimal trading route

    Args:
        req: PredictReq with symbol and upstream_url

    Returns:
        Analysis results including features, prediction, and updated configs
    """
    # Fetch and parse notice
    features = await upbit_fetch(req.upstream_url)
    if not features.symbol:
        features.symbol = req.symbol.upper()

    # Generate prediction
    prediction = predict(features)

    # Update configuration files
    pipeline_config, settings_config = patch_configs(
        features.symbol,
        prediction,
        PIPELINE_YAML,
        SETTINGS_YAML
    )

    # Log to history
    add_history('notice_predict', {
        'symbol': features.symbol,
        'route': prediction.get('route'),
        'summary': prediction.get('summary'),
        'cases': prediction.get('cases', []),
        'dex_mentions': features.dex_mentions,
        'tge_terms': features.tge_signals,
        'source': features.source_url,
    })

    # Update state
    await _mark('predict', 'PREPO')

    return {
        'ok': True,
        'features': features.__dict__,
        'prediction': prediction,
        'pipeline': pipeline_config,
        'settings': settings_config
    }

@app.post('/api/case/ingest')
async def case_ingest(req: CaseReq):
    parsed = parse_case(req.title, req.content)
    pipe, sett = apply_to_configs(parsed, PIPELINE_YAML, SETTINGS_YAML)
    add_history('case_ingest', {
        'parsed': parsed,
    })
    await _mark('ingest','WATCH')
    return {'ok':True,'parsed': parsed,'pipeline': pipe,'settings': sett}

@app.post('/api/bridge/suggest')
async def bridge_suggest_api(req: BridgeReq):
    from app.bridge.suggester import suggest as _sg
    out = _sg(req.src_chain, req.dst_chain, req.token, req.gas_ok)
    S.bridge_last = out.get("candidates", [])
    S.bridge_meta = {'needs_bridge': out.get('needs_bridge'), 'notes': out.get('notes', [])}
    if S.bridge_mode == "auto":
        S.bridge_choice = out.get("choice")
    
    add_history('bridge_suggest', {
        'src': req.src_chain,
        'dst': req.dst_chain,
        'token': req.token,
        'choice': out.get('choice'),
        'needs_bridge': out.get('needs_bridge'),
        'notes': out.get('notes'),
    })
    # 브릿지 이벤트 발생 시뮬레이션 (테스트용)
    if S.bridge_choice:
        event = {
            "bridge": S.bridge_choice,
            "status": "preview",
            "expected_result": "success" if time.time() % 2 > 1 else "fail",
            "duration_hint": round(30 + 60 * (time.time() % 1), 1),
            "message": "추천 경로 시뮬레이션 (실제 브릿지 실행 아님)"
        }
        await broadcast_ws('bridge_event', event)
    
    await _mark('bridge_suggest','BRIDGE')
    return {'ok':True,'mode': S.bridge_mode, 'selected': S.bridge_choice, 'gas_prices': S.gas_prices, **out}


@app.post('/api/bridge/set')
async def bridge_set(req: BridgeModeReq):
    if req.mode not in ("auto","manual"):
        return {"ok": False, "msg": "mode must be auto|manual"}
    S.bridge_mode = req.mode
    if req.mode == "manual":
        S.bridge_choice = req.name
    await _mark('bridge_set','BRIDGE')
    return {"ok": True, "mode": S.bridge_mode, "selected": S.bridge_choice}


@app.get('/api/bridge/status')
async def bridge_status():
    # 테스트용 통계 데이터
    stats = {}
    for name in ["LayerZero", "Stargate", "Orbiter"]:
        success_rate = 0.7 + 0.3 * (hash(name + str(int(time.time()/300))) % 100) / 100
        stats[name] = {
            "reliability_24h": success_rate,
            "reliability_1h": success_rate * 0.9 + 0.1,
            "avg_duration_min": round(5 + 10 * (hash(name) % 100) / 100, 1),
            "recent_events": [
                {
                    "time": time.strftime("%H:%M:%S", time.localtime(time.time() - i*60)),
                    "status": "success" if i % 3 > 0 else "fail",
                    "error": "Timeout" if i % 3 == 0 else None,
                    "duration": round(30 + 60 * (hash(str(i)) % 100) / 100, 1)
                }
                for i in range(5)
            ]
        }
    
    return {
        "ok": True,
        "mode": S.bridge_mode,
        "selected": S.bridge_choice,
        "candidates": S.bridge_last,
        "meta": S.bridge_meta,
        "stats": stats
    }

@app.post('/api/monitor/check')
async def monitor_check(req: MonitorReq):
    analysis = await fetch_upbit_notice_analysis(req.notice_url)
    cmc_id = req.cmc_id
    if not cmc_id:
        slug = (req.cmc_slug or analysis.symbol or "").lower()
        if slug:
            cmc_id = await cmc_lookup_id(slug)
    market_pairs = await cmc_fetch_market_pairs(cmc_id, req.market_limit) if cmc_id else []
    premiums = summarise_premiums(market_pairs, req.reference_quote or "USDT") if market_pairs else {}

    upbit_symbol = analysis.symbol.upper() if analysis.symbol else None
    orderbooks = []
    if upbit_symbol:
        target_markets = []
        for market in analysis.markets:
            target_markets.append(f"{market}-{upbit_symbol}")
        if "USDT" not in analysis.markets:
            target_markets.append(f"USDT-{upbit_symbol}")
        if "BTC" not in analysis.markets:
            target_markets.append(f"BTC-{upbit_symbol}")
        seen = set()
        for market in target_markets:
            if market in seen:
                continue
            seen.add(market)
            try:
                ob = await fetch_orderbook(market, depth=20)
                orderbooks.append({"market": market, "data": ob})
            except Exception as e:
                orderbooks.append({"market": market, "error": str(e)})

    snapshot = {
        "notice": analysis.__dict__,
        "cmc": {
            "id": cmc_id,
            "pairs": market_pairs,
            "premium": premiums,
        },
        "gas": S.gas_prices,
        "orderbooks": orderbooks,
        "bridge_hint": {
            "networks": analysis.networks,
            "needs_bridge": bool(analysis.networks and analysis.networks[0] not in ("KRW", "CEX")),
        },
        "monitor_quote": req.reference_quote or "USDT",
    }

    add_history('monitor_check', snapshot)
    return {"ok": True, **snapshot}

@app.get('/api/health/risk')
async def health_risk():
    try:
        r=yaml.safe_load(open('config/risk.yaml','r',encoding='utf-8'))
        return {'ok':True, 'risk': r}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post('/api/start')
async def start(req: StartReq):
    S.running=True
    await _mark('start','DEPOSIT')
    return {'ok':True,'running':True}

@app.post('/api/stop')
async def stop():
    S.running=False
    await _mark('stop','DONE')
    return {'ok':True}

@app.get('/api/history/recent')
async def history_recent(limit: int = 30):
    limit=min(max(limit,1),100)
    return {'ok':True,'items': recent_history(limit)}

@app.get('/api/tge/status')
async def tge_status():
    return {'ok':True, **S.tge_snapshot}

@app.get('/api/market/orderbook')
async def market_orderbook(market: str | None = None, depth: int = 10):
    try:
        if not market:
            s = yaml.safe_load(open(SETTINGS_YAML, 'r')) if os.path.exists(SETTINGS_YAML) else {}
            market = s.get('general', {}).get('market')
            if not market:
                p = yaml.safe_load(open(PIPELINE_YAML, 'r')) if os.path.exists(PIPELINE_YAML) else {}
                symbol = p.get('symbol', 'XXXX')
                market = f"KRW-{symbol}"
        data = await fetch_orderbook(market, depth=depth)
        return {'ok':True, **data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get('/api/portfolio/overview')
async def portfolio_overview_api(symbol: str | None = None):
    data = await portfolio_overview(symbol)
    return {'ok': True, **data}

@app.get('/api/guides')
async def guides_api():
    return {'ok': True, **load_guides()}

@app.get('/api/guides/{symbol}')
async def guides_symbol_api(symbol: str):
    """Get execution guide for a specific symbol"""
    from backend.token_analyzer import analyze_token

    analysis = await analyze_token(symbol)
    route = analysis.recommended_route

    # Generate action steps based on route
    steps = []
    if route == 'TGE_PREBUY':
        steps = [
            {'id': '1', 'title': 'TGE 플랫폼 확인', 'description': '토큰 런치패드/런치풀 참여', 'type': 'buy', 'status': 'pending'},
            {'id': '2', 'title': '토큰 수령', 'description': 'TGE 완료 후 토큰 수령', 'type': 'wait', 'status': 'pending'},
            {'id': '3', 'title': '업비트 상장 대기', 'description': 'KRW 마켓 상장 대기', 'type': 'wait', 'status': 'pending'},
            {'id': '4', 'title': '업비트 매도', 'description': 'KRW 마켓에서 매도', 'type': 'sell', 'status': 'pending'},
        ]
    elif route == 'DEX_PREBUY':
        steps = [
            {'id': '1', 'title': 'DEX 매수', 'description': 'Jupiter/Uniswap에서 토큰 매수', 'type': 'buy', 'status': 'pending'},
            {'id': '2', 'title': '입금 네트워크 확인', 'description': '업비트 입금 지원 네트워크 확인', 'type': 'wait', 'status': 'pending'},
            {'id': '3', 'title': '업비트 입금', 'description': '토큰을 업비트로 전송', 'type': 'deposit', 'status': 'pending'},
            {'id': '4', 'title': '업비트 매도', 'description': 'KRW 마켓에서 매도', 'type': 'sell', 'status': 'pending'},
        ]
    elif route == 'FUTURES_HEDGE':
        steps = [
            {'id': '1', 'title': 'DEX 매수', 'description': '현물 토큰 매수', 'type': 'buy', 'status': 'pending'},
            {'id': '2', 'title': '선물 숏 오픈', 'description': 'Bybit/Binance 선물 숏 포지션', 'type': 'sell', 'status': 'pending'},
            {'id': '3', 'title': '업비트 입금', 'description': '현물 토큰 업비트로 전송', 'type': 'deposit', 'status': 'pending'},
            {'id': '4', 'title': '동시 청산', 'description': '업비트 매도 + 선물 청산', 'type': 'sell', 'status': 'pending'},
        ]
    else:  # CEX_TO_CEX
        steps = [
            {'id': '1', 'title': '외부 CEX 매수', 'description': 'Binance/Bybit에서 토큰 매수', 'type': 'buy', 'status': 'pending'},
            {'id': '2', 'title': '출금', 'description': '외부 CEX에서 토큰 출금', 'type': 'withdraw', 'status': 'pending'},
            {'id': '3', 'title': '업비트 입금', 'description': '토큰을 업비트로 입금', 'type': 'deposit', 'status': 'pending'},
            {'id': '4', 'title': '업비트 매도', 'description': 'KRW 마켓에서 매도', 'type': 'sell', 'status': 'pending'},
        ]

    return {
        'ok': True,
        'symbol': symbol,
        'route': route,
        'steps': steps,
        'estimated_time': '15-30분',
    }

@app.get('/api/token/{symbol}/analysis')
async def token_analysis_api(symbol: str):
    """Get comprehensive token analysis"""
    from backend.token_analyzer import get_token_analysis

    analysis = await get_token_analysis(symbol)
    return {'ok': True, **analysis}

@app.get('/api/notices/recent')
async def notices_recent_api(limit: int = 50):
    """Get recent notices - fetches actual Upbit announcements via Playwright"""
    from backend.notice_scraper import scrape_upbit_notices

    try:
        notices = await scrape_upbit_notices(limit)
        return {'ok': True, 'notices': notices}
    except Exception as e:
        print(f"Error fetching Upbit notices: {e}")
        return {'ok': False, 'notices': [], 'error': str(e)}

@app.get('/api/prices/{symbol}/history')
async def prices_history_api(symbol: str, timeframe: str = '15m'):
    """Get historical OHLCV data for a symbol"""
    import httpx

    # Fetch from Upbit
    market = f"KRW-{symbol.upper()}"
    interval_map = {
        '1m': 'minutes/1',
        '5m': 'minutes/5',
        '15m': 'minutes/15',
        '1h': 'minutes/60',
        '4h': 'minutes/240',
        '1d': 'days',
    }
    interval = interval_map.get(timeframe, 'minutes/15')

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(
                f"https://api.upbit.com/v1/candles/{interval}",
                params={"market": market, "count": 200}
            )
            resp.raise_for_status()
            candles = resp.json()

            # Transform to OHLC format
            data = []
            for candle in reversed(candles):
                data.append({
                    'time': int(candle['timestamp'] / 1000),
                    'open': candle['opening_price'],
                    'high': candle['high_price'],
                    'low': candle['low_price'],
                    'close': candle['trade_price'],
                    'volume': candle['candle_acc_trade_volume'],
                })

            return {'ok': True, 'data': data}
    except Exception as e:
        return {'ok': False, 'error': str(e), 'data': []}

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    S.ws_clients.append(websocket)
    try:
        while True:
            try:
                # Wait for message with timeout (30 seconds)
                # If no ping received within 30s, connection is likely dead
                data = await asyncio.wait_for(
                    websocket.receive_text(),
                    timeout=30.0
                )
                if data == "ping":
                    await websocket.send_text("pong")
            except asyncio.TimeoutError:
                # No message for 30s - check if connection is still alive
                try:
                    await websocket.send_text('{"type":"heartbeat"}')
                except Exception:
                    break  # Connection is dead
            except Exception as e:
                # Connection closed or other error
                break
    finally:
        if websocket in S.ws_clients:
            S.ws_clients.remove(websocket)

async def broadcast_ws(msg_type: str, data: dict):
    """브로드캐스트 WebSocket 메시지를 전송"""
    message = json.dumps({"type": msg_type, "data": data})
    for client in S.ws_clients.copy():
        try:
            await client.send_text(message)
        except Exception:
            try:
                S.ws_clients.remove(client)
            except ValueError:
                pass

# 가스 가격 업데이트 태스크
async def gas_price_update():
    while True:
        # 실제로는 체인 RPC에서 가져와야 하지만, 예시를 위해 랜덤 변동
        for chain in S.gas_prices:
            base = {'ETH': 25.0, 'ARB': 0.1, 'BASE': 0.1, 'BSC': 3.0}[chain]
            S.gas_prices[chain] = base * (0.8 + 0.4 * time.time() % 1)
        
        if S.ws_clients:  # 연결된 클라이언트가 있을 때만 전송
            await broadcast_ws('gas_update', S.gas_prices)
        
        await asyncio.sleep(5)  # 5초마다 업데이트

async def tge_watch_loop():
    async def handle_alert(alert: dict):
        S.tge_snapshot = tge_scanner.snapshot()
        add_history('tge_alert', alert)
        await broadcast_ws('tge_alert', alert)
    await tge_scanner.run(handle_alert)

async def tge_snapshot_loop():
    while True:
        S.tge_snapshot = tge_scanner.snapshot()
        await asyncio.sleep(30)

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(gas_price_update())
    asyncio.create_task(tge_watch_loop())
    asyncio.create_task(tge_snapshot_loop())
