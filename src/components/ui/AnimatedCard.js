import React, { useRef, useEffect } from 'react';
import { View, Animated, TouchableOpacity, Pressable } from 'react-native';
import { styles } from '../constants/styles';

export default function AnimatedCard({ 
  children, 
  onPress, 
  style = {}, 
  animated = true,
  delay = 0,
  animationType = 'slideUp',
  themed,
  isDark = false 
}) {
  const animatedValue = useRef(new Animated.Value(0)).current;
  const scaleValue = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (animated) {
      const timer = setTimeout(() => {
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: 400,
          delay,
          useNativeDriver: true,
        }).start();
      }, delay);

      return () => clearTimeout(timer);
    }
  }, [animated, delay, animatedValue]);

  const getAnimationStyle = () => {
    switch (animationType) {
      case 'slideUp':
        return {
          transform: [
            {
              translateY: animatedValue.interpolate({
                inputRange: [0, 1],
                outputRange: [50, 0],
              }),
            },
            { scale: scaleValue },
          ],
          opacity: animatedValue,
        };
      case 'fadeIn':
        return {
          opacity: animatedValue,
          transform: [{ scale: scaleValue }],
        };
      case 'scaleIn':
        return {
          transform: [
            {
              scale: animatedValue.interpolate({
                inputRange: [0, 1],
                outputRange: [0.9, 1],
              }),
            },
          ],
          opacity: animatedValue,
        };
      default:
        return {
          opacity: animatedValue,
          transform: [{ scale: scaleValue }],
        };
    }
  };

  const handlePressIn = () => {
    Animated.spring(scaleValue, {
      toValue: 0.98,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleValue, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const CardComponent = onPress ? Pressable : View;

  return (
    <Animated.View style={[getAnimationStyle(), style]}>
      <CardComponent
        onPress={onPress}
        onPressIn={onPress ? handlePressIn : undefined}
        onPressOut={onPress ? handlePressOut : undefined}
        style={[
          styles.modernCard,
          {
            borderColor: themed?.border || (isDark ? '#333' : '#e0e0e0'),
            backgroundColor: themed?.surface || (isDark ? '#1e1e1e' : '#ffffff'),
          },
        ]}
      >
        {children}
      </CardComponent>
    </Animated.View>
  );
}

// Animated Button Component
export function AnimatedButton({ 
  title, 
  onPress, 
  style = {}, 
  textStyle = {},
  themed,
  isDark = false,
  disabled = false,
  loading = false 
}) {
  const scaleValue = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (!disabled && !loading) {
      Animated.spring(scaleValue, {
        toValue: 0.95,
        useNativeDriver: true,
      }).start();
    }
  };

  const handlePressOut = () => {
    if (!disabled && !loading) {
      Animated.spring(scaleValue, {
        toValue: 1,
        useNativeDriver: true,
      }).start();
    }
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleValue }] }}>
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || loading}
        style={[
          styles.primaryBtn,
          {
            backgroundColor: disabled || loading 
              ? (isDark ? '#333' : '#ccc') 
              : (themed?.primary || '#4cdf20'),
            opacity: disabled || loading ? 0.6 : 1,
          },
          style,
        ]}
      >
        <Text style={[styles.primaryBtnText, textStyle]}>
          {loading ? 'Yükleniyor...' : title}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

// Animated List Item
export function AnimatedListItem({ 
  children, 
  index = 0, 
  onPress, 
  themed,
  isDark = false 
}) {
  return (
    <AnimatedCard
      onPress={onPress}
      delay={index * 100}
      animationType="slideUp"
      themed={themed}
      isDark={isDark}
      style={{ marginBottom: 12 }}
    >
      {children}
    </AnimatedCard>
  );
}
