import React, { useState } from 'react';
import { formatBRL, formatNumberBR } from '../utils/calculations';

export interface PieSlice {
  id: string;
  label: string;
  value: number;
  color: string;
}

interface PieChartProps {
  slices: PieSlice[];
  total: number;
}

export const PieChart: React.FC<PieChartProps> = ({ slices, total }) => {
  const [activeId, setActiveId] = useState<string | null>(null);
  const nonZeroSlices = slices.filter((s) => s.value > 0);

  if (total <= 0 || nonZeroSlices.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-choco-200 bg-cream-100/60 p-8 text-center">
        <p className="text-sm font-medium text-choco-700">
          Adicione ingredientes ou custos para visualizar a distribuição no gráfico.
        </p>
      </div>
    );
  }

  const size = 220;
  const center = size / 2;
  const radius = 84;
  const innerRadius = 46;

  let cumulativeAngle = -Math.PI / 2;

  const paths = nonZeroSlices.map((slice) => {
    const ratio = slice.value / total;
    const angle = ratio * Math.PI * 2;
    const startAngle = cumulativeAngle;
    const endAngle = cumulativeAngle + angle;
    cumulativeAngle = endAngle;

    // Full circle single slice edge case
    if (nonZeroSlices.length === 1) {
      return {
        ...slice,
        percent: 100,
        isFullCircle: true,
        d: '',
      };
    }

    const x1 = center + radius * Math.cos(startAngle);
    const y1 = center + radius * Math.sin(startAngle);
    const x2 = center + radius * Math.cos(endAngle);
    const y2 = center + radius * Math.sin(endAngle);

    const ix1 = center + innerRadius * Math.cos(endAngle);
    const iy1 = center + innerRadius * Math.sin(endAngle);
    const ix2 = center + innerRadius * Math.cos(startAngle);
    const iy2 = center + innerRadius * Math.sin(startAngle);

    const largeArc = angle > Math.PI ? 1 : 0;

    const d = [
      `M ${x1} ${y1}`,
      `A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`,
      `L ${ix1} ${iy1}`,
      `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${ix2} ${iy2}`,
      'Z',
    ].join(' ');

    return {
      ...slice,
      percent: ratio * 100,
      isFullCircle: false,
      d,
    };
  });

  const activeSlice = paths.find((p) => p.id === activeId) || null;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative shrink-0">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label="Gráfico de pizza da composição de custos"
          className="overflow-visible"
        >
          {paths.map((slice) => {
            const isActive = activeId === slice.id;
            if (slice.isFullCircle) {
              return (
                <g key={slice.id}>
                  <circle
                    cx={center}
                    cy={center}
                    r={radius}
                    fill={slice.color}
                    onMouseEnter={() => setActiveId(slice.id)}
                    onMouseLeave={() => setActiveId(null)}
                    onClick={() => setActiveId(isActive ? null : slice.id)}
                    className="cursor-pointer transition-opacity duration-150"
                  />
                  <circle cx={center} cy={center} r={innerRadius} fill="#FFFFFF" />
                </g>
              );
            }
            return (
              <path
                key={slice.id}
                d={slice.d}
                fill={slice.color}
                stroke="#FFFFFF"
                strokeWidth={2}
                transform={isActive ? `translate(${center}, ${center}) scale(1.04) translate(${-center}, ${-center})` : undefined}
                onMouseEnter={() => setActiveId(slice.id)}
                onMouseLeave={() => setActiveId(null)}
                onClick={() => setActiveId(isActive ? null : slice.id)}
                className="cursor-pointer transition-transform duration-150"
              />
            );
          })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          <span className="text-[11px] font-medium text-choco-500 truncate max-w-[84px]">
            {activeSlice ? activeSlice.label : 'Custo total'}
          </span>
          <span className="font-mono text-sm font-semibold text-choco-900 tabular-nums">
            {activeSlice ? formatBRL(activeSlice.value) : formatBRL(total)}
          </span>
          {activeSlice && (
            <span className="font-mono text-[11px] text-choco-700 tabular-nums">
              {formatNumberBR(activeSlice.percent, 1)}%
            </span>
          )}
        </div>
      </div>

      <div className="w-full flex-1 space-y-2.5">
        {slices.map((slice) => {
          const percent = total > 0 ? (slice.value / total) * 100 : 0;
          const isActive = activeId === slice.id;
          return (
            <button
              key={slice.id}
              type="button"
              onMouseEnter={() => setActiveId(slice.id)}
              onMouseLeave={() => setActiveId(null)}
              onClick={() => setActiveId(isActive ? null : slice.id)}
              className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors cursor-pointer ${
                isActive ? 'bg-cream-100' : 'hover:bg-cream-50'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-sm"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="text-sm font-medium text-choco-900 truncate">
                  {slice.label}
                </span>
              </div>
              <div className="flex items-center gap-3 shrink-0 font-mono text-xs tabular-nums">
                <span className="text-choco-500 w-12 text-right">
                  {formatNumberBR(percent, 1)}%
                </span>
                <span className="font-semibold text-choco-900 w-20 text-right">
                  {formatBRL(slice.value)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
