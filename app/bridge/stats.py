from dataclasses import dataclass
from typing import Dict, List, Optional
import time, json, os
from datetime import datetime, timedelta

STATS_FILE = "data/bridge_stats.json"
os.makedirs("data", exist_ok=True)

@dataclass
class BridgeEvent:
    bridge: str
    src_chain: str
    dst_chain: str
    token: str
    status: str  # success | error
    duration: float
    fee_usd: float
    error_msg: str = ""
    timestamp: float = 0.0

    def __post_init__(self):
        self.timestamp = time.time()

class BridgeStats:
    def __init__(self):
        self.events: List[BridgeEvent] = []
        self.load()
    
    def load(self):
        try:
            if os.path.exists(STATS_FILE):
                with open(STATS_FILE, 'r') as f:
                    data = json.load(f)
                    self.events = [BridgeEvent(**e) for e in data]
        except Exception as e:
            print(f"Warning: Failed to load bridge stats: {e}")
    
    def save(self):
        with open(STATS_FILE, 'w') as f:
            json.dump([e.__dict__ for e in self.events], f)
    
    def add_event(self, event: BridgeEvent):
        self.events.append(event)
        self.events = self.events[-1000:]  # Keep last 1000 events
        self.save()
    
    def get_reliability(self, bridge: str, window: int = 24) -> float:
        """최근 {window}시간 동안의 성공률"""
        cutoff = time.time() - (window * 3600)
        recent = [e for e in self.events 
                 if e.bridge == bridge and e.timestamp > cutoff]
        if not recent: return 0.9  # 기본값
        success = sum(1 for e in recent if e.status == "success")
        return success / len(recent)
    
    def get_avg_duration(self, bridge: str, window: int = 24) -> float:
        """최근 {window}시간 동안의 평균 소요시간"""
        cutoff = time.time() - (window * 3600)
        success = [e for e in self.events 
                  if e.bridge == bridge and e.timestamp > cutoff 
                  and e.status == "success"]
        if not success: return 0.0
        return sum(e.duration for e in success) / len(success)
    
    def get_bridge_summary(self, bridge: str) -> Dict:
        """브릿지별 통계 요약"""
        rel_24h = self.get_reliability(bridge, 24)
        rel_1h = self.get_reliability(bridge, 1)
        avg_dur = self.get_avg_duration(bridge, 24)
        recent = [e for e in self.events 
                 if e.bridge == bridge][-5:]  # 최근 5건
        
        return {
            "reliability_24h": round(rel_24h, 3),
            "reliability_1h": round(rel_1h, 3),
            "avg_duration_min": round(avg_dur / 60, 1),
            "recent_events": [
                {
                    "time": datetime.fromtimestamp(e.timestamp).strftime("%H:%M:%S"),
                    "status": e.status,
                    "duration": round(e.duration, 1),
                    "error": e.error_msg
                } for e in recent
            ]
        }