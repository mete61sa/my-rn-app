import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, Easing } from 'react-native';
import { styles } from '../constants/styles';

export default function LoadingSpinner({ 
  size = 40, 
  color = '#4cdf20', 
  text = 'Yükleniyor...', 
  themed,
  isDark = false 
}) {
  const spinValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const spin = () => {
      spinValue.setValue(0);
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      }).start(() => spin());
    };
    spin();
  }, [spinValue]);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={[styles.loadingContainer, { backgroundColor: themed?.background || 'transparent' }]}>
      <Animated.View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 3,
          borderColor: isDark ? '#333' : '#f0f0f0',
          borderTopColor: color,
          transform: [{ rotate: spin }],
        }}
      />
      {text && (
        <Text style={[styles.loadingText, { color: themed?.textSecondary || '#666' }]}>
          {text}
        </Text>
      )}
    </View>
  );
}
