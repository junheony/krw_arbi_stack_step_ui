import React from 'react';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { OrderbookData, StatusResponse } from '../../types';
import { formatNumber as fmtNum } from '../../utils/formatters';

interface OrderbookCardProps {
  orderbook: OrderbookData | null;
  status: StatusResponse | null;
  orderbookLoading: boolean;
  onRefresh: () => void;
}

export const OrderbookCard: React.FC<OrderbookCardProps> = ({
  orderbook,
  status,
  orderbookLoading,
  onRefresh,
}) => {
  return (
    <Card
      title="Upbit Orderbook"
      right={<Badge text={orderbook?.market || status?.market || '-'} tone="default" />}
    >
      <div className="flex justify-between items-center mb-2">
        <div className="text-xs text-gray-500">
          총 호가량 Ask {fmtNum(orderbook?.total_ask_size, 3)} · Bid{' '}
          {fmtNum(orderbook?.total_bid_size, 3)}
        </div>
        <Button
          variant="default"
          onClick={onRefresh}
          disabled={orderbookLoading}
          style={{ opacity: orderbookLoading ? 0.6 : 1 }}
        >
          {orderbookLoading ? '불러오는 중…' : '새로고침'}
        </Button>
      </div>

      <div className="grid grid-cols-4 gap-2 text-[11px] text-gray-500 mb-1">
        <div className="text-right">Ask Size</div>
        <div className="text-right">Ask Price</div>
        <div className="text-left">Bid Price</div>
        <div className="text-left">Bid Size</div>
      </div>

      <div className="max-h-[220px] overflow-auto border border-gray-200 rounded-lg">
        {(orderbook?.units || []).slice(0, 12).map((unit: any, idx: number) => (
          <div
            key={idx}
            className={`grid grid-cols-4 gap-2 px-3 py-2 text-xs ${
              idx % 2 === 0 ? 'bg-gray-50' : 'bg-white'
            }`}
          >
            <div className="text-right text-red-700">{fmtNum(unit.ask_size, 3)}</div>
            <div className="text-right text-red-700">{fmtNum(unit.ask_price, 1)}</div>
            <div className="text-left text-green-700">{fmtNum(unit.bid_price, 1)}</div>
            <div className="text-left text-green-700">{fmtNum(unit.bid_size, 3)}</div>
          </div>
        ))}

        {(!orderbook?.units || orderbook.units.length === 0) && (
          <div className="p-3 text-center text-gray-500 text-xs">
            오더북 데이터를 불러오지 못했습니다.
          </div>
        )}
      </div>

      {orderbook?.timestamp && (
        <div className="mt-2 text-[11px] text-gray-400">
          업데이트: {new Date(orderbook.timestamp).toLocaleTimeString()}
        </div>
      )}
    </Card>
  );
};
