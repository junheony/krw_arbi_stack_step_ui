from typing import Dict, Set, Optional
from fastapi import WebSocket
import json, asyncio
from datetime import datetime

class NotificationManager:
    def __init__(self):
        self.connections: Set[WebSocket] = set()
        self.last_broadcast: Dict = {}
    
    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.connections.add(websocket)
        # 연결 즉시 최근 상태 전송
        if self.last_broadcast:
            await websocket.send_json(self.last_broadcast)
    
    def disconnect(self, websocket: WebSocket):
        self.connections.remove(websocket)
    
    async def broadcast(self, message: Dict):
        """모든 연결된 클라이언트에 메시지 전송"""
        self.last_broadcast = message
        disconnected = set()
        for conn in self.connections:
            try:
                await conn.send_json(message)
            except:
                disconnected.add(conn)
        
        # 끊어진 연결 정리
        for conn in disconnected:
            self.connections.remove(conn)
    
    async def broadcast_bridge_event(self, event: Dict):
        """브릿지 이벤트 발생시 알림"""
        await self.broadcast({
            "type": "bridge_event",
            "data": event,
            "timestamp": datetime.now().isoformat()
        })
    
    async def broadcast_gas_update(self, prices: Dict[str, float]):
        """가스비 업데이트시 알림"""
        await self.broadcast({
            "type": "gas_update",
            "data": prices,
            "timestamp": datetime.now().isoformat()
        })
    
    async def broadcast_status(self, status: Dict):
        """상태 변경시 알림"""
        await self.broadcast({
            "type": "status_update",
            "data": status,
            "timestamp": datetime.now().isoformat()
        })

# 싱글톤 인스턴스
manager = NotificationManager()