import React, { useEffect, useRef, useState } from 'react';
import {
  createChart,
  IChartApi,
  ISeriesApi,
  CandlestickSeries,
  LineSeries,
  HistogramSeries,
  AreaSeries,
  CandlestickData,
  Time,
  LineData,
  HistogramData,
  AreaData,
} from 'lightweight-charts';

export interface OHLCData {
  time: number; // Unix timestamp in seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

interface PriceChartProps {
  symbol: string;
  data: OHLCData[];
  dexPriceData?: { time: number; value: number }[];
  height?: number;
  onTimeframeChange?: (timeframe: string) => void;
  currentTimeframe?: string;
}

const TIMEFRAMES = ['1m', '5m', '15m', '1h', '4h', '1d'];

export const PriceChart: React.FC<PriceChartProps> = ({
  symbol,
  data,
  dexPriceData,
  height = 400,
  onTimeframeChange,
  currentTimeframe = '15m',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const dexLineSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const [showDexOverlay, setShowDexOverlay] = useState(true);

  useEffect(() => {
    if (!containerRef.current) return;

    // Create chart
    const chart = createChart(containerRef.current, {
      width: containerRef.current.clientWidth,
      height: height,
      layout: {
        background: { color: '#0B0E11' },
        textColor: '#848E9C',
      },
      grid: {
        vertLines: { color: '#1E2329' },
        horzLines: { color: '#1E2329' },
      },
      crosshair: {
        mode: 1, // Normal
        vertLine: {
          color: '#F0B90B',
          width: 1,
          style: 2, // Dashed
          labelBackgroundColor: '#F0B90B',
        },
        horzLine: {
          color: '#F0B90B',
          width: 1,
          style: 2,
          labelBackgroundColor: '#F0B90B',
        },
      },
      rightPriceScale: {
        borderColor: '#1E2329',
        scaleMargins: {
          top: 0.1,
          bottom: 0.2,
        },
      },
      timeScale: {
        borderColor: '#1E2329',
        timeVisible: true,
        secondsVisible: false,
      },
    });

    chartRef.current = chart;

    // Add candlestick series
    const candlestickSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#00C076',
      downColor: '#F6465D',
      borderUpColor: '#00C076',
      borderDownColor: '#F6465D',
      wickUpColor: '#00C076',
      wickDownColor: '#F6465D',
    });
    candlestickSeriesRef.current = candlestickSeries;

    // Add volume histogram
    const volumeSeries = chart.addSeries(HistogramSeries, {
      color: '#26a69a',
      priceFormat: {
        type: 'volume',
      },
      priceScaleId: '', // overlay on main pane
    });
    volumeSeries.priceScale().applyOptions({
      scaleMargins: {
        top: 0.8,
        bottom: 0,
      },
    });
    volumeSeriesRef.current = volumeSeries;

    // Add DEX price line if enabled
    if (showDexOverlay) {
      const dexLineSeries = chart.addSeries(LineSeries, {
        color: '#F0B90B',
        lineWidth: 1,
        lineStyle: 2, // Dashed
        title: 'DEX',
      });
      dexLineSeriesRef.current = dexLineSeries;
    }

    // Handle resize
    const handleResize = () => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, [height, showDexOverlay]);

  // Update data
  useEffect(() => {
    if (!candlestickSeriesRef.current) return;

    const candleData: CandlestickData<Time>[] = data.map(d => ({
      time: d.time as Time,
      open: d.open,
      high: d.high,
      low: d.low,
      close: d.close,
    }));

    candlestickSeriesRef.current.setData(candleData);

    // Update volume
    if (volumeSeriesRef.current) {
      const volumeData: HistogramData<Time>[] = data.map(d => ({
        time: d.time as Time,
        value: d.volume || 0,
        color: d.close >= d.open ? 'rgba(0, 192, 118, 0.3)' : 'rgba(246, 70, 93, 0.3)',
      }));
      volumeSeriesRef.current.setData(volumeData);
    }

    // Fit content
    chartRef.current?.timeScale().fitContent();
  }, [data]);

  // Update DEX overlay
  useEffect(() => {
    if (!dexLineSeriesRef.current || !dexPriceData) return;

    const lineData: LineData<Time>[] = dexPriceData.map(d => ({
      time: d.time as Time,
      value: d.value,
    }));

    dexLineSeriesRef.current.setData(lineData);
  }, [dexPriceData]);

  // Get latest price info
  const latestCandle = data[data.length - 1];
  const prevCandle = data[data.length - 2];
  const priceChange = latestCandle && prevCandle ? latestCandle.close - prevCandle.close : 0;
  const priceChangePercent = prevCandle ? (priceChange / prevCandle.close) * 100 : 0;
  const isUp = priceChange >= 0;

  return (
    <div className="h-full flex flex-col bg-surface-3">
      {/* Chart Header */}
      <div className="flex-shrink-0 px-4 py-2 flex items-center justify-between border-b border-surface-2 bg-surface-1">
        {/* Symbol & Price */}
        <div className="flex items-center gap-4">
          <div>
            <span className="text-lg font-bold text-white">{symbol}</span>
            <span className="text-sm text-trade-neutral ml-1">/KRW</span>
          </div>
          {latestCandle && (
            <div className="flex items-center gap-3">
              <span className={`text-xl font-mono font-bold ${isUp ? 'text-up' : 'text-down'}`}>
                {latestCandle.close.toLocaleString()}
              </span>
              <span className={`text-sm ${isUp ? 'text-up' : 'text-down'}`}>
                {isUp ? '+' : ''}{priceChange.toLocaleString()} ({isUp ? '+' : ''}{priceChangePercent.toFixed(2)}%)
              </span>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          {/* Timeframe selector */}
          <div className="flex bg-surface-2 rounded-lg p-0.5">
            {TIMEFRAMES.map(tf => (
              <button
                key={tf}
                onClick={() => onTimeframeChange?.(tf)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                  currentTimeframe === tf
                    ? 'bg-trade-accent text-surface-3'
                    : 'text-trade-neutral hover:text-white'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          {/* DEX overlay toggle */}
          <button
            onClick={() => setShowDexOverlay(!showDexOverlay)}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
              showDexOverlay
                ? 'bg-trade-accent/20 text-trade-accent'
                : 'bg-surface-2 text-trade-neutral hover:text-white'
            }`}
          >
            DEX 가격
          </button>
        </div>
      </div>

      {/* Chart Container */}
      <div ref={containerRef} className="flex-1" />

      {/* Legend */}
      {showDexOverlay && dexPriceData && dexPriceData.length > 0 && (
        <div className="flex-shrink-0 px-4 py-1 border-t border-surface-2 bg-surface-1">
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1">
              <div className="w-3 h-0.5 bg-up" />
              <span className="text-trade-neutral">CEX (Upbit)</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-0.5 bg-trade-accent" style={{ borderStyle: 'dashed' }} />
              <span className="text-trade-neutral">DEX</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Simple line chart for spread visualization
export const SpreadChart: React.FC<{
  data: { time: number; spread: number; spreadPercent: number }[];
  height?: number;
}> = ({ data, height = 150 }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || data.length === 0) return;

    const chart = createChart(containerRef.current, {
      width: containerRef.current.clientWidth,
      height: height,
      layout: {
        background: { color: '#1E2329' },
        textColor: '#848E9C',
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { color: '#2B3139' },
      },
      rightPriceScale: {
        borderColor: '#2B3139',
      },
      timeScale: {
        borderColor: '#2B3139',
        visible: false,
      },
    });

    const areaSeries = chart.addSeries(AreaSeries, {
      lineColor: '#F0B90B',
      topColor: 'rgba(240, 185, 11, 0.3)',
      bottomColor: 'rgba(240, 185, 11, 0.0)',
      lineWidth: 2,
    });

    const lineData: AreaData<Time>[] = data.map(d => ({
      time: d.time as Time,
      value: d.spreadPercent,
    }));

    areaSeries.setData(lineData);
    chart.timeScale().fitContent();

    const handleResize = () => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, [data, height]);

  const latestSpread = data[data.length - 1];

  return (
    <div className="bg-surface-2 rounded-lg overflow-hidden">
      <div className="px-3 py-2 flex items-center justify-between border-b border-surface-3">
        <span className="text-xs font-medium text-trade-neutral">CEX/DEX 스프레드</span>
        {latestSpread && (
          <span className={`text-sm font-mono font-bold ${latestSpread.spreadPercent > 0 ? 'text-up' : 'text-down'}`}>
            {latestSpread.spreadPercent > 0 ? '+' : ''}{latestSpread.spreadPercent.toFixed(2)}%
          </span>
        )}
      </div>
      <div ref={containerRef} />
    </div>
  );
};

export default PriceChart;
