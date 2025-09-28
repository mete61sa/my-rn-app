import React, { useEffect, useRef } from 'react';
import { View, Animated, Dimensions } from 'react-native';
import { styles } from '../constants/styles';

const { width: screenWidth } = Dimensions.get('window');

export default function ShimmerEffect({ 
  width = '100%', 
  height = 20, 
  borderRadius = 8,
  isDark = false,
  style = {} 
}) {
  const shimmerValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const shimmer = () => {
      shimmerValue.setValue(0);
      Animated.timing(shimmerValue, {
        toValue: 1,
        duration: 1500,
        easing: Animated.Easing.linear,
        useNativeDriver: true,
      }).start(() => shimmer());
    };
    shimmer();
  }, [shimmerValue]);

  const translateX = shimmerValue.interpolate({
    inputRange: [0, 1],
    outputRange: [-screenWidth, screenWidth],
  });

  return (
    <View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: isDark ? '#333' : '#f0f0f0',
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <Animated.View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: isDark ? '#444' : '#e0e0e0',
          transform: [{ translateX }],
        }}
      />
    </View>
  );
}

// Shimmer Card Component
export function ShimmerCard({ isDark = false, style = {} }) {
  return (
    <View style={[styles.modernCard, { borderColor: isDark ? '#333' : '#e0e0e0' }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
        <ShimmerEffect width={40} height={40} borderRadius={20} isDark={isDark} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <ShimmerEffect width="70%" height={16} isDark={isDark} style={{ marginBottom: 8 }} />
          <ShimmerEffect width="50%" height={14} isDark={isDark} />
        </View>
      </View>
      <ShimmerEffect width="100%" height={12} isDark={isDark} style={{ marginBottom: 8 }} />
      <ShimmerEffect width="80%" height={12} isDark={isDark} />
    </View>
  );
}

// Shimmer List Component
export function ShimmerList({ count = 3, isDark = false }) {
  return (
    <View>
      {Array.from({ length: count }).map((_, index) => (
        <ShimmerCard key={index} isDark={isDark} style={{ marginBottom: 16 }} />
      ))}
    </View>
  );
}
