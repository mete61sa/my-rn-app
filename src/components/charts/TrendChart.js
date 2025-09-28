import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';

export default function TrendChart({ data, themed, isDark, chartWidth }) {
  if (!data || data.length === 0) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: themed.textSecondary }}>Veri yok</Text>
      </View>
    );
  }

  const maxValue = Math.max(...data.map(d => (d && isFinite(d.value) ? d.value : 0)));
  const chartHeight = 120;
  const width = Math.max(200, Math.min(chartWidth || 300, 600));
  const pointSpacing = width / Math.max(1, (data.length - 1));

  const getY = (value) => {
    const safeMax = maxValue > 0 && isFinite(maxValue) ? maxValue : 1;
    const safeVal = isFinite(value) ? value : 0;
    return chartHeight - (safeVal / safeMax) * chartHeight;
  };

  const getX = (index) => {
    return (index / Math.max(1, (data.length - 1))) * width;
  };

  return (
    <Svg width={width} height={chartHeight + 20} viewBox={`0 0 ${width} ${chartHeight + 20}`}>
      {/* Trend çizgisi */}
      <Path
        d={data.map((item, index) => 
          `${index === 0 ? 'M' : 'L'} ${getX(index)} ${getY(item?.value || 0)}`
        ).join(' ')}
        stroke={themed.primary}
        strokeWidth="2"
        fill="none"
      />

      {/* Noktalar */}
      {data.map((item, index) => (
        <Circle
          key={index}
          cx={getX(index)}
          cy={getY(item?.value || 0)}
          r="4"
          fill={themed.primary}
        />
      ))}
    </Svg>
  );
}
