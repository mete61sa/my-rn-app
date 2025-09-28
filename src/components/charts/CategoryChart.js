import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Path, Circle, Text as SvgText } from 'react-native-svg';

export default function CategoryChart({ data, themed, isDark, chartWidth }) {
  if (!data || data.length === 0) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: themed.textSecondary }}>Veri yok</Text>
      </View>
    );
  }

  const total = data.reduce((sum, item) => sum + (item.amount || 0), 0);
  const centerX = (chartWidth || 200) / 2;
  const centerY = 100;
  const radius = 80;
  let currentAngle = 0;

  const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F'];

  return (
    <Svg width={chartWidth || 200} height={200} viewBox={`0 0 ${chartWidth || 200} 200`}>
      {data.map((item, index) => {
        const percentage = total > 0 ? (item.amount || 0) / total : 0;
        const angle = percentage * 360;
        const startAngle = currentAngle;
        const endAngle = currentAngle + angle;
        
        const x1 = centerX + radius * Math.cos((startAngle - 90) * Math.PI / 180);
        const y1 = centerY + radius * Math.sin((startAngle - 90) * Math.PI / 180);
        const x2 = centerX + radius * Math.cos((endAngle - 90) * Math.PI / 180);
        const y2 = centerY + radius * Math.sin((endAngle - 90) * Math.PI / 180);
        
        const largeArcFlag = angle > 180 ? 1 : 0;
        
        const pathData = [
          `M ${centerX} ${centerY}`,
          `L ${x1} ${y1}`,
          `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
          'Z'
        ].join(' ');
        
        currentAngle += angle;
        
        return (
          <Path
            key={index}
            d={pathData}
            fill={colors[index % colors.length]}
            opacity={0.8}
          />
        );
      })}
    
      {/* Merkez daire */}
      <Circle
        cx={centerX}
        cy={centerY}
        r={30}
        fill={themed.background}
      />
      
      <SvgText
        x={centerX}
        y={centerY + 5}
        textAnchor="middle"
        fontSize="12"
        fill={themed.textPrimary}
        fontWeight="bold"
      >
        {data.length}
      </SvgText>
    </Svg>
  );
}
