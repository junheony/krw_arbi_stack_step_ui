import os
import re
import yaml


def parse_case(title: str, content: str) -> dict:
    """공지/케이스 타이틀과 내용에서 심볼 및 경로를 추출합니다."""
    symbol = None

    # 1. 타이틀에서 괄호 내 심볼 추출 (예: "ORDER (ORD) 상장")
    if title:
        m = re.search(r"\(([A-Z0-9]{2,20})\)", title.upper())
        if m:
            symbol = m.group(1)

    # 2. 타이틀에서 대문자 심볼 추출 (예: "ORDER 상장")
    if not symbol and title:
        m = re.search(r"\b([A-Z0-9]{2,12})\b", title.upper())
        if m:
            symbol = m.group(1)

    # 3. 내용에서 괄호 내 심볼 추출
    if not symbol and content:
        m = re.search(r"\(([A-Z0-9]{2,20})\)", content.upper())
        if m:
            symbol = m.group(1)

    # 경로 추론 (TGE/DEX 키워드 감지)
    combined_text = ((title or '') + ' ' + (content or '')).lower()
    tge_keywords = ['tge', 'launchpad', 'launchpool', 'ido', 'ieo', 'airdrop']
    dex_keywords = ['dex', 'uniswap', 'jupiter', 'raydium', 'pancake', 'sushiswap']

    if any(kw in combined_text for kw in tge_keywords):
        route = 'TGE_PREBUY'
    elif any(kw in combined_text for kw in dex_keywords):
        route = 'DEX_PREBUY'
    else:
        route = 'CEX_TO_CEX'

    return {'title': title, 'symbol': symbol, 'route_suggestion': route}


def apply_to_configs(
    parsed: dict,
    pipeline_path: str = 'config/pipeline.yaml',
    settings_path: str = 'config/settings.yaml'
) -> tuple:
    """파싱된 케이스 정보를 설정 파일에 적용합니다."""

    # 파이프라인 설정 로드 (없으면 기본값)
    try:
        with open(pipeline_path, 'r', encoding='utf-8') as f:
            p = yaml.safe_load(f) or {}
    except FileNotFoundError:
        p = {}
    except Exception:
        p = {}

    # 파싱 결과 적용
    if parsed.get('symbol'):
        p['symbol'] = parsed['symbol']
    if parsed.get('route_suggestion'):
        p['route'] = parsed['route_suggestion']

    # 설정 파일 저장
    os.makedirs(os.path.dirname(pipeline_path) or '.', exist_ok=True)
    with open(pipeline_path, 'w', encoding='utf-8') as f:
        yaml.safe_dump(p, f, allow_unicode=True)

    # settings 설정 로드 (없으면 기본값)
    try:
        with open(settings_path, 'r', encoding='utf-8') as f:
            s = yaml.safe_load(f) or {}
    except Exception:
        s = {}

    # 기본값 설정
    if not s:
        s = {
            'dry_run': True,
            'general': {'market': f"KRW-{p.get('symbol', 'XXXX')}"}
        }

    with open(settings_path, 'w', encoding='utf-8') as f:
        yaml.safe_dump(s, f, allow_unicode=True)

    return p, s
