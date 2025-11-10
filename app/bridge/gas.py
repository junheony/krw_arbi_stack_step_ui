from typing import Dict, Optional
import httpx, asyncio
from datetime import datetime, timedelta

class GasMonitor:
    def __init__(self):
        self.cache = {}
        self.cache_time = {}
        self.threshold_gwei = {
            'ETH': 35,    # Mainnet
            'ARB': 0.3,   # Arbitrum
            'BASE': 0.2,  # Base
            'BSC': 5,     # BNB Chain
            'MATIC': 100  # Polygon
        }
    
    async def get_gas_price(self, chain: str) -> Optional[float]:
        """체인별 현재 가스비 조회 (Gwei)"""
        now = datetime.now()
        # 1분 캐시
        if chain in self.cache_time:
            if now - self.cache_time[chain] < timedelta(minutes=1):
                return self.cache.get(chain)
        
        try:
            # 실제 구현시 체인별 RPC나 가스 API로 교체
            endpoints = {
                'ETH': 'https://api.etherscan.io/api?module=gastracker&action=gasoracle',
                'ARB': 'https://api.arbiscan.io/api?module=gastracker&action=gasoracle',
                'BSC': 'https://api.bscscan.com/api?module=gastracker&action=gasoracle',
            }
            if chain not in endpoints:
                return None
                
            async with httpx.AsyncClient(timeout=2.0) as client:
                r = await client.get(endpoints[chain])
                if r.status_code == 200:
                    data = r.json()
                    # API 응답 구조에 따라 파싱
                    if 'result' in data:
                        price = float(data['result']['SafeGasPrice'])
                        self.cache[chain] = price
                        self.cache_time[chain] = now
                        return price
        except Exception as e:
            print(f"Failed to get {chain} gas price:", e)
        return None
    
    def is_gas_ok(self, chain: str, price: Optional[float] = None) -> bool:
        """체인별 가스비 수용 가능 여부"""
        if price is None:
            price = self.cache.get(chain)
            if price is None:
                return True  # 확인 불가시 안전하게 True
        
        threshold = self.threshold_gwei.get(chain)
        if not threshold:
            return True
        
        return price <= threshold
    
    async def get_all_gas_prices(self) -> Dict[str, Optional[float]]:
        """모든 체인 가스비 병렬 조회"""
        tasks = []
        for chain in self.threshold_gwei.keys():
            tasks.append(self.get_gas_price(chain))
        
        prices = await asyncio.gather(*tasks)
        return dict(zip(self.threshold_gwei.keys(), prices))

# 싱글톤 인스턴스
monitor = GasMonitor()