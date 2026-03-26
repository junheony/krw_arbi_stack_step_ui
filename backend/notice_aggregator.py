"""
실시간 공지 수집기
Upbit, Bithumb 등의 거래소 공지를 실시간으로 수집하고 WebSocket으로 브로드캐스트합니다.
"""
import asyncio
import hashlib
import logging
import re
from dataclasses import dataclass, asdict
from datetime import datetime
from typing import Any, Callable, Dict, List, Optional, Set

import httpx

logger = logging.getLogger(__name__)

@dataclass
class Notice:
    id: str
    source: str  # 'upbit', 'bithumb', 'binance', 'telegram'
    title: str
    symbol: Optional[str]
    type: str  # 'listing', 'delisting', 'maintenance', 'airdrop', 'tge', 'other'
    timestamp: int  # Unix timestamp in ms
    url: Optional[str] = None
    content: Optional[str] = None
    analyzed: bool = False

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


class NoticeAggregator:
    """거래소 공지 수집기"""

    def __init__(self):
        self.seen_ids: Set[str] = set()
        self.notices: List[Notice] = []
        self.callbacks: List[Callable[[Notice], None]] = []
        self._running = False
        self._tasks: List[asyncio.Task] = []

    def on_notice(self, callback: Callable[[Notice], None]):
        """새 공지 콜백 등록"""
        self.callbacks.append(callback)

    def _emit(self, notice: Notice):
        """콜백 호출"""
        for cb in self.callbacks:
            try:
                cb(notice)
            except Exception as e:
                logger.error(f"Callback error: {e}")

    def _generate_id(self, source: str, title: str, timestamp: int) -> str:
        """공지 ID 생성 (중복 방지용)"""
        content = f"{source}:{title}:{timestamp}"
        return hashlib.md5(content.encode()).hexdigest()[:16]

    def _extract_symbol(self, title: str, content: str = "") -> Optional[str]:
        """제목/내용에서 심볼 추출"""
        combined = (title + " " + content).upper()

        # 괄호 안의 심볼 (예: "ORDER(ORD) 상장")
        match = re.search(r"\(([A-Z0-9]{2,12})\)", combined)
        if match:
            return match.group(1)

        # 대문자 심볼 패턴 (예: "BTC 상장")
        match = re.search(r"\b([A-Z]{2,12})\b", combined)
        if match and match.group(1) not in {'KRW', 'BTC', 'USDT', 'THE', 'AND', 'FOR', 'NEW'}:
            return match.group(1)

        return None

    def _detect_type(self, title: str, content: str = "") -> str:
        """공지 유형 감지"""
        combined = (title + " " + content).lower()

        # 상장
        if any(kw in combined for kw in ['상장', 'listing', '신규 마켓', '거래 지원']):
            return 'listing'

        # 상장폐지
        if any(kw in combined for kw in ['상장폐지', 'delisting', '거래 종료', '거래지원 종료']):
            return 'delisting'

        # 점검
        if any(kw in combined for kw in ['점검', 'maintenance', '지갑 점검', '입출금 중단']):
            return 'maintenance'

        # 에어드랍
        if any(kw in combined for kw in ['에어드랍', 'airdrop', '무료 지급']):
            return 'airdrop'

        # TGE
        if any(kw in combined for kw in ['tge', 'launchpad', 'launchpool', 'ido', 'ieo']):
            return 'tge'

        return 'other'

    async def _fetch_upbit_notices(self) -> List[Notice]:
        """업비트 공지 가져오기"""
        notices: List[Notice] = []
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                # 업비트 공지 API (비공식)
                resp = await client.get(
                    "https://api-manager.upbit.com/api/v1/notices",
                    params={"page": 1, "per_page": 20, "thread_name": "general"}
                )
                resp.raise_for_status()
                data = resp.json()

                for item in data.get("data", {}).get("list", []):
                    title = item.get("title", "")
                    created_at = item.get("created_at", "")

                    # 타임스탬프 파싱
                    try:
                        dt = datetime.fromisoformat(created_at.replace("Z", "+00:00"))
                        timestamp = int(dt.timestamp() * 1000)
                    except Exception:
                        timestamp = int(datetime.now().timestamp() * 1000)

                    notice_id = self._generate_id("upbit", title, timestamp)

                    if notice_id not in self.seen_ids:
                        notice = Notice(
                            id=notice_id,
                            source="upbit",
                            title=title,
                            symbol=self._extract_symbol(title),
                            type=self._detect_type(title),
                            timestamp=timestamp,
                            url=f"https://upbit.com/service_center/notice?id={item.get('id', '')}",
                        )
                        notices.append(notice)

        except Exception as e:
            logger.warning(f"Failed to fetch Upbit notices: {e}")

        return notices

    async def _fetch_bithumb_notices(self) -> List[Notice]:
        """빗썸 공지 가져오기"""
        notices: List[Notice] = []
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.get(
                    "https://cafe.bithumb.com/view/board-contents/1",
                    headers={"Accept": "application/json"}
                )
                resp.raise_for_status()
                data = resp.json()

                for item in data.get("data", []):
                    title = item.get("title", "")
                    created_at = item.get("createDate", "")

                    try:
                        dt = datetime.fromisoformat(created_at.replace("Z", "+00:00"))
                        timestamp = int(dt.timestamp() * 1000)
                    except Exception:
                        timestamp = int(datetime.now().timestamp() * 1000)

                    notice_id = self._generate_id("bithumb", title, timestamp)

                    if notice_id not in self.seen_ids:
                        notice = Notice(
                            id=notice_id,
                            source="bithumb",
                            title=title,
                            symbol=self._extract_symbol(title),
                            type=self._detect_type(title),
                            timestamp=timestamp,
                            url=f"https://cafe.bithumb.com/view/board-contents/1/{item.get('boardId', '')}",
                        )
                        notices.append(notice)

        except Exception as e:
            logger.warning(f"Failed to fetch Bithumb notices: {e}")

        return notices

    async def _poll_loop(self, fetch_func, interval: float = 30.0):
        """폴링 루프"""
        while self._running:
            try:
                new_notices = await fetch_func()
                for notice in new_notices:
                    if notice.id not in self.seen_ids:
                        self.seen_ids.add(notice.id)
                        self.notices.append(notice)
                        self._emit(notice)
                        logger.info(f"New notice: [{notice.source}] {notice.title}")
            except Exception as e:
                logger.error(f"Poll error: {e}")

            await asyncio.sleep(interval)

    async def start(self):
        """수집 시작"""
        if self._running:
            return

        self._running = True
        logger.info("Starting notice aggregator...")

        # 각 거래소별 폴링 태스크 시작
        self._tasks = [
            asyncio.create_task(self._poll_loop(self._fetch_upbit_notices, 30.0)),
            asyncio.create_task(self._poll_loop(self._fetch_bithumb_notices, 30.0)),
        ]

    async def stop(self):
        """수집 중지"""
        self._running = False
        for task in self._tasks:
            task.cancel()
        self._tasks = []
        logger.info("Notice aggregator stopped")

    def get_recent(self, limit: int = 50) -> List[Dict[str, Any]]:
        """최근 공지 목록"""
        sorted_notices = sorted(self.notices, key=lambda n: n.timestamp, reverse=True)
        return [n.to_dict() for n in sorted_notices[:limit]]


# 전역 인스턴스
aggregator = NoticeAggregator()


async def get_recent_notices(limit: int = 50) -> List[Dict[str, Any]]:
    """최근 공지 조회 API"""
    return aggregator.get_recent(limit)


async def start_aggregator():
    """수집기 시작"""
    await aggregator.start()


async def stop_aggregator():
    """수집기 종료"""
    await aggregator.stop()
