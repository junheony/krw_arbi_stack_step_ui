import fcntl
import json
import logging
import time
from pathlib import Path
from typing import Any, Dict, List

logger = logging.getLogger(__name__)

DATA_FILE = Path("data/history.json")
MAX_HISTORY_ITEMS = 200


def _ensure_dir():
    """데이터 디렉토리가 존재하는지 확인합니다."""
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)


def _load() -> List[Dict[str, Any]]:
    """히스토리 데이터를 로드합니다."""
    _ensure_dir()
    if not DATA_FILE.exists():
        return []
    try:
        with open(DATA_FILE, 'r', encoding='utf-8') as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    except json.JSONDecodeError as e:
        logger.warning(f"History file corrupted, backing up and resetting: {e}")
        # 손상된 파일 백업
        backup_path = DATA_FILE.with_suffix('.json.bak')
        try:
            DATA_FILE.rename(backup_path)
        except Exception:
            pass
        return []
    except Exception as e:
        logger.error(f"Failed to load history: {e}")
        return []


def _save(rows: List[Dict[str, Any]]):
    """히스토리 데이터를 저장합니다 (파일 잠금 적용)."""
    _ensure_dir()
    trimmed = rows[-MAX_HISTORY_ITEMS:]
    try:
        with open(DATA_FILE, 'w', encoding='utf-8') as f:
            # 파일 잠금 (Unix)
            try:
                fcntl.flock(f.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
            except (IOError, OSError):
                # 잠금 실패 시에도 진행 (Windows 호환)
                pass
            try:
                json.dump(trimmed, f, ensure_ascii=False, indent=2, default=str)
            finally:
                try:
                    fcntl.flock(f.fileno(), fcntl.LOCK_UN)
                except (IOError, OSError):
                    pass
    except Exception as e:
        logger.error(f"Failed to save history: {e}")


def add_event(event_type: str, payload: Dict[str, Any]):
    """이벤트를 히스토리에 추가합니다."""
    rows = _load()
    rows.append({
        "type": event_type,
        "payload": payload,
        "ts": time.time(),
    })
    _save(rows)


def recent(limit: int = 30) -> List[Dict[str, Any]]:
    """최근 이벤트를 조회합니다."""
    rows = _load()
    return list(reversed(rows[-limit:]))


def clear():
    """히스토리를 초기화합니다."""
    _save([])
