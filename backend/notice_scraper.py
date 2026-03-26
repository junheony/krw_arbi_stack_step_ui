"""
업비트 공지사항 크롤러
Playwright를 사용하여 실제 공지를 가져옵니다.
"""
import asyncio
import re
import json
import os
from datetime import datetime
from typing import List, Dict
from playwright.async_api import async_playwright

# 캐시 파일 경로
CACHE_FILE = os.path.join(os.path.dirname(__file__), 'notice_cache.json')
CACHE_TTL = 60  # 60초 캐시


def load_cache() -> Dict:
    """캐시 파일 로드"""
    if os.path.exists(CACHE_FILE):
        try:
            with open(CACHE_FILE, 'r', encoding='utf-8') as f:
                return json.load(f)
        except:
            pass
    return {'notices': [], 'timestamp': 0}


def save_cache(notices: List[Dict]):
    """캐시 파일 저장"""
    try:
        with open(CACHE_FILE, 'w', encoding='utf-8') as f:
            json.dump({
                'notices': notices,
                'timestamp': datetime.now().timestamp()
            }, f, ensure_ascii=False, indent=2)
    except Exception as e:
        print(f"Cache save error: {e}")


def parse_notice(n: Dict) -> Dict:
    """공지 데이터 파싱"""
    title = n.get('title', '')
    notice_id = n.get('id', 0)
    listed_at = n.get('listed_at', '') or n.get('first_listed_at', '')
    category = n.get('category', '')

    # 타입 판별
    notice_type = 'other'
    # 신규 상장: "신규 거래지원 안내" 포함해야 함
    if '신규 거래지원' in title and '안내' in title:
        notice_type = 'listing'
    elif '거래지원 종료' in title or '상장폐지' in title or '유의종목' in title:
        notice_type = 'delisting'
    elif '입출금' in title and ('중단' in title or '일시' in title):
        notice_type = 'maintenance'
    elif '에어드랍' in title or '에어드롭' in title:
        notice_type = 'airdrop'
    elif category == '입출금':
        notice_type = 'maintenance'

    # 심볼 추출
    symbol = None
    symbol_match = re.search(r'\(([A-Z0-9]{2,10})\)', title)
    if symbol_match:
        symbol = symbol_match.group(1)

    # 타임스탬프 파싱
    ts = int(datetime.now().timestamp() * 1000)
    if listed_at:
        try:
            # ISO 형식: 2025-12-16T18:57:06+09:00
            dt = datetime.fromisoformat(listed_at.replace('Z', '+00:00'))
            ts = int(dt.timestamp() * 1000)
        except:
            pass

    return {
        'id': f'upbit-{notice_id}',
        'source': 'upbit',
        'title': title,
        'symbol': symbol,
        'type': notice_type,
        'timestamp': ts,
        'url': f'https://upbit.com/service_center/notice?id={notice_id}',
        'analyzed': False,
        'category': category,
    }


async def scrape_upbit_notices(limit: int = 30, max_pages: int = 5) -> List[Dict]:
    """
    업비트 공지사항 API에서 실제 공지를 가져옵니다.
    거래지원(신규 상장) 공지만 필터링합니다.
    """
    # 캐시 확인
    cache = load_cache()
    if datetime.now().timestamp() - cache.get('timestamp', 0) < CACHE_TTL:
        cached = cache.get('notices', [])
        if len(cached) >= limit:
            return cached[:limit]

    notices = []

    try:
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True)
            context = await browser.new_context()
            page = await context.new_page()

            # 첫 페이지 로드로 쿠키/세션 획득
            await page.goto('https://upbit.com/service_center/notice', wait_until='networkidle', timeout=30000)
            await asyncio.sleep(1)

            # 쿠키 가져오기
            cookies = await context.cookies()
            cookie_str = '; '.join([f"{c['name']}={c['value']}" for c in cookies])

            await browser.close()

        # httpx로 여러 페이지 가져오기
        import httpx
        async with httpx.AsyncClient(timeout=15.0) as client:
            for page_num in range(1, max_pages + 1):
                try:
                    resp = await client.get(
                        "https://api-manager.upbit.com/api/v1/announcements",
                        params={"os": "web", "page": page_num, "per_page": 20, "category": "all"},
                        headers={
                            "Accept": "application/json",
                            "User-Agent": "Mozilla/5.0",
                            "Cookie": cookie_str,
                            "Referer": "https://upbit.com/service_center/notice",
                        }
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        if data.get('success'):
                            raw_notices = data.get('data', {}).get('notices', [])
                            for n in raw_notices:
                                parsed = parse_notice(n)
                                if parsed['type'] == 'listing':
                                    notices.append(parsed)

                            # 충분히 모았으면 중단
                            if len(notices) >= limit:
                                break
                except Exception as e:
                    print(f"Page {page_num} fetch error: {e}")
                    continue

    except Exception as e:
        print(f"Upbit notice scrape error: {e}")
        return cache.get('notices', [])[:limit]

    # 중복 제거 (ID 기준)
    seen_ids = set()
    unique_notices = []
    for n in notices:
        if n['id'] not in seen_ids:
            seen_ids.add(n['id'])
            unique_notices.append(n)

    # 최신순 정렬
    unique_notices.sort(key=lambda x: -x['timestamp'])

    # 캐시 저장
    if unique_notices:
        save_cache(unique_notices)

    return unique_notices[:limit]


# 테스트
if __name__ == '__main__':
    async def test():
        notices = await scrape_upbit_notices(15)
        print(f"총 {len(notices)}개 공지")
        for n in notices:
            dt = datetime.fromtimestamp(n['timestamp'] / 1000).strftime('%m/%d')
            print(f"[{n['type']:12}] {n['symbol'] or '-':6} | {dt} | {n['title'][:45]}")

    asyncio.run(test())
