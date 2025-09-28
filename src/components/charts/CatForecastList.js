import React from 'react';
import { View, Text } from 'react-native';
import { formatAmount, convertFromTRY } from '../../utils/helpers';
import { ML_BASE } from '../../utils/config';

export default function CatForecastList({ themed, isDark, currency, rates, transactions }) {
  const [items, setItems] = React.useState([]);
  
  React.useEffect(() => {
    const run = async () => {
      try {
        const res = await fetch(`${ML_BASE}/ml/forecast_by_category`, { 
          method:'POST', 
          headers:{'Content-Type':'application/json'}, 
          body: JSON.stringify({ transactions }) 
        });
        const j = await res.json();
        if (j.ok) setItems(j.items||[]);
      } catch {}
    };
    run();
  }, [transactions]);

  if (!items.length) return null;

  return (
    <View style={{ gap: 6 }}>
      {items.slice(0, 5).map((item, idx) => (
        <View key={idx} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ color: themed.textSecondary, fontSize: 12 }}>{item.category}</Text>
          <Text style={{ color: themed.textPrimary, fontSize: 12, fontWeight: '600' }}>
            {formatAmount(convertFromTRY(item.forecast, currency, rates), currency)}
          </Text>
        </View>
      ))}
    </View>
  );
}
