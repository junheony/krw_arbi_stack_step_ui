import React from 'react';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { StatusResponse } from '../../types';
import { formatTime } from '../../utils/formatters';

interface GasPriceProps {
  chain: string;
  price: number;
}

const GasPrice: React.FC<GasPriceProps> = ({ chain, price }) => {
  if (price === null || price === undefined) return null;

  const isHigh: boolean =
    ({
      ETH: price > 35,
      ARB: price > 0.3,
      BASE: price > 0.2,
      BSC: price > 5,
    }[chain] as boolean) || false;

  return (
    <Badge text={`${chain} Gas: ${price.toFixed(1)} Gwei`} tone={isHigh ? 'danger' : 'ok'} />
  );
};

interface StatusBoardCardProps {
  status: StatusResponse | null;
  baseUrl: string;
  onBaseUrlChange: (url: string) => void;
  predictionSummary: any;
  gasPrices: Record<string, number>;
  isMobile?: boolean;
}

export const StatusBoardCard: React.FC<StatusBoardCardProps> = ({
  status,
  baseUrl,
  onBaseUrlChange,
  predictionSummary,
  gasPrices,
  isMobile = false,
}) => {
  const statusSnapshot = [
    { label: 'Route', value: status?.route ?? '-' },
    { label: 'Market', value: status?.market ?? '-' },
    { label: 'Running', value: status?.running ? 'Live' : 'Idle' },
    { label: 'Step', value: status?.step ?? '-' },
    { label: 'Bridge Mode', value: status?.bridge?.mode ?? '-' },
    { label: 'Bridge Pick', value: status?.bridge?.selected ?? '-' },
    { label: 'Last Action', value: status?.last_action ?? '-' },
    { label: 'Updated', value: status?.last_ts ? formatTime(status.last_ts) : '-' },
    {
      label: 'Forecast',
      value: predictionSummary?.network
        ? `${predictionSummary.network}/${predictionSummary.speed}`
        : '-',
    },
  ];

  return (
    <Card
      title="Status Board"
      right={<Badge text={status?.step || '-'} tone={status?.running ? 'info' : 'default'} />}
    >
      <div className="flex flex-col gap-3">
        <div>
          <div className="text-xs text-gray-600 mb-1">Backend Base URL</div>
          <input
            className="w-full px-2 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={baseUrl}
            onChange={(e) => onBaseUrlChange(e.target.value)}
          />
        </div>

        <div className={`grid gap-3 ${isMobile ? 'grid-cols-2' : 'grid-cols-4'}`}>
          {statusSnapshot.map((item, idx) => (
            <div
              key={idx}
              className="bg-white border border-gray-200 rounded-xl p-3"
            >
              <div className="text-[11px] text-gray-500 mb-1">{item.label}</div>
              <div className="font-bold text-sm">{item.value}</div>
            </div>
          ))}
        </div>

        {Object.keys(gasPrices).length > 0 && (
          <div className="mt-3">
            <div className="text-xs font-semibold mb-2 text-gray-500">가스 가격 (Gwei)</div>
            <div className="flex gap-2 flex-wrap">
              {Object.entries(gasPrices).map(([chain, price]) => (
                <GasPrice key={chain} chain={chain} price={price} />
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};
