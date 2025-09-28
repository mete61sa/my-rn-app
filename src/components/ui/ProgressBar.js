import React, { useEffect, useRef } from 'react';
import { View, Text, Animated } from 'react-native';
import { styles } from '../constants/styles';
import { formatAmount } from '../../utils/helpers';

export default function ProgressBar({ 
  progress = 0, 
  total = 100, 
  height = 8, 
  color = '#4cdf20',
  backgroundColor = '#e0e0e0',
  showPercentage = true,
  animated = true,
  themed,
  isDark = false 
}) {
  const animatedValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (animated) {
      Animated.timing(animatedValue, {
        toValue: progress / total,
        duration: 800,
        useNativeDriver: false,
      }).start();
    } else {
      animatedValue.setValue(progress / total);
    }
  }, [progress, total, animated, animatedValue]);

  const percentage = Math.round((progress / total) * 100);

  return (
    <View style={{ marginVertical: 8 }}>
      {showPercentage && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
          <Text style={{ 
            fontSize: 12, 
            color: themed?.textSecondary || (isDark ? '#b0b0b0' : '#666'),
            fontWeight: '600' 
          }}>
            İlerleme
          </Text>
          <Text style={{ 
            fontSize: 12, 
            color: themed?.textPrimary || (isDark ? '#ffffff' : '#333'),
            fontWeight: '600' 
          }}>
            {percentage}%
          </Text>
        </View>
      )}
      <View
        style={[
          styles.progressBar,
          {
            height,
            backgroundColor: isDark ? '#333' : backgroundColor,
            borderRadius: height / 2,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.progressFill,
            {
              height: '100%',
              backgroundColor: color,
              borderRadius: height / 2,
              width: animatedValue.interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      </View>
    </View>
  );
}

// Circular Progress Component
export function CircularProgress({ 
  progress = 0, 
  total = 100, 
  size = 80, 
  strokeWidth = 6,
  color = '#4cdf20',
  backgroundColor = '#e0e0e0',
  showPercentage = true,
  themed,
  isDark = false 
}) {
  const animatedValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animatedValue, {
      toValue: progress / total,
      duration: 1000,
      useNativeDriver: false,
    }).start();
  }, [progress, total, animatedValue]);

  const percentage = Math.round((progress / total) * 100);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ position: 'relative', width: size, height: size }}>
        {/* Background Circle */}
        <View
          style={{
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: strokeWidth,
            borderColor: isDark ? '#333' : backgroundColor,
          }}
        />
        {/* Progress Circle */}
        <Animated.View
          style={{
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: strokeWidth,
            borderColor: color,
            borderTopColor: color,
            borderRightColor: color,
            borderBottomColor: 'transparent',
            borderLeftColor: 'transparent',
            transform: [
              {
                rotate: animatedValue.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', '360deg'],
                }),
              },
            ],
          }}
        />
        {/* Percentage Text */}
        {showPercentage && (
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <Text
              style={{
                fontSize: size * 0.2,
                fontWeight: '700',
                color: themed?.textPrimary || (isDark ? '#ffffff' : '#333'),
              }}
            >
              {percentage}%
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

// Budget Progress Component
export function BudgetProgress({ 
  spent = 0, 
  limit = 100, 
  currency = 'TL',
  themed,
  isDark = false 
}) {
  const percentage = Math.min((spent / limit) * 100, 100);
  const isOverBudget = spent > limit;
  const color = isOverBudget ? '#ff6b6b' : '#4cdf20';

  return (
    <View style={{ marginVertical: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
        <Text style={{ 
          fontSize: 12, 
          color: themed?.textSecondary || (isDark ? '#b0b0b0' : '#666'),
          fontWeight: '600' 
        }}>
          Harcanan: {formatAmount(spent, currency)}
        </Text>
        <Text style={{ 
          fontSize: 12, 
          color: themed?.textPrimary || (isDark ? '#ffffff' : '#333'),
          fontWeight: '600' 
        }}>
          Limit: {formatAmount(limit, currency)}
        </Text>
      </View>
      <ProgressBar
        progress={spent}
        total={limit}
        color={color}
        themed={themed}
        isDark={isDark}
        showPercentage={false}
      />
      {isOverBudget && (
        <Text style={{ 
          fontSize: 11, 
          color: '#ff6b6b', 
          marginTop: 4,
          fontWeight: '600' 
        }}>
          ⚠️ Bütçe aşıldı!
        </Text>
      )}
    </View>
  );
}
