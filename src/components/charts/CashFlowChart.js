import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Path, Circle, Rect } from 'react-native-svg';

export default function CashFlowChart({ data, themed, isDark, chartWidth }) {
  if (!data || data.length === 0) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: themed.textSecondary }}>Veri yok</Text>
      </View>
    );
  }

  const maxValue = Math.max(
    ...data.map(d => Math.max(d.income || 0, d.expense || 0, Math.abs(d.net || 0)))
  );
  const chartHeight = 150;
  const width = Math.max(220, Math.min(chartWidth || 320, 800));
  const barWidth = width / Math.max(1, data.length);

  const getY = (value) => {
    const safeMax = maxValue > 0 && isFinite(maxValue) ? maxValue : 1;
    const safeVal = isFinite(value) ? value : 0;
    return chartHeight - (safeVal / safeMax) * chartHeight;
  };

  const getX = (index) => {
    return index * barWidth + barWidth / 2;
  };

  return (
    <Svg width={width} height={chartHeight + 20} viewBox={`0 0 ${width} ${chartHeight + 20}`}>
      {/* Gelir çubukları */}
      {data.map((item, index) => (
        <Rect
          key={`income-${index}`}
          x={index * barWidth + 5}
          y={getY(item.income || 0)}
          width={barWidth / 3}
          height={chartHeight - getY(item.income || 0)}
          fill="#4cdf20"
          opacity={0.7}
        />
      ))}
      
      {/* Gider çubukları */}
      {data.map((item, index) => (
        <Rect
          key={`expense-${index}`}
          x={index * barWidth + barWidth / 3 + 5}
          y={getY(item.expense || 0)}
          width={barWidth / 3}
          height={chartHeight - getY(item.expense || 0)}
          fill="#ff6b6b"
          opacity={0.7}
        />
      ))}

      {/* Net çizgisi */}
      <Path
        d={data.map((item, index) => 
          `${index === 0 ? 'M' : 'L'} ${getX(index)} ${getY(Math.abs(item.net || 0))}`
        ).join(' ')}
        stroke={themed.primary}
        strokeWidth="2"
        fill="none"
      />

      {/* Net noktaları */}
      {data.map((item, index) => (
        <Circle
          key={`net-${index}`}
          cx={getX(index)}
          cy={getY(Math.abs(item.net || 0))}
          r="3"
          fill={themed.primary}
        />
      ))}
    </Svg>
  );
}
