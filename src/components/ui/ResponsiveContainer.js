import React from 'react';
import { View, Dimensions, useWindowDimensions, TextInput, TouchableOpacity } from 'react-native';
import { styles, responsive } from '../constants/styles';

export default function ResponsiveContainer({ 
  children, 
  style = {}, 
  maxWidth = 768,
  centered = true 
}) {
  const { width } = useWindowDimensions();
  const isTablet = width > 768;

  const containerStyle = {
    ...(centered && isTablet && {
      maxWidth: maxWidth,
      alignSelf: 'center',
      width: '100%',
    }),
    ...style,
  };

  return (
    <View style={containerStyle}>
      {children}
    </View>
  );
}

// Responsive Grid Component
export function ResponsiveGrid({ 
  children, 
  columns = 2, 
  gap = 16,
  style = {} 
}) {
  const { width } = useWindowDimensions();
  const isTablet = width > 768;
  const actualColumns = isTablet ? Math.min(columns * 2, 4) : columns;

  const itemWidth = (width - (gap * (actualColumns + 1))) / actualColumns;

  return (
    <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap }, style]}>
      {React.Children.map(children, (child, index) => (
        <View key={index} style={{ width: itemWidth }}>
          {child}
        </View>
      ))}
    </View>
  );
}

// Responsive Text Component
export function ResponsiveText({ 
  children, 
  style = {}, 
  baseSize = 16,
  tabletMultiplier = 1.2 
}) {
  const { width } = useWindowDimensions();
  const isTablet = width > 768;
  const fontSize = isTablet ? baseSize * tabletMultiplier : baseSize;

  return (
    <Text style={[{ fontSize }, style]}>
      {children}
    </Text>
  );
}

// Responsive Card Component
export function ResponsiveCard({ 
  children, 
  style = {},
  themed,
  isDark = false 
}) {
  const { width } = useWindowDimensions();
  const isTablet = width > 768;

  return (
    <View
      style={[
        styles.modernCard,
        {
          padding: isTablet ? 24 : 16,
          marginHorizontal: isTablet ? 0 : 16,
          maxWidth: isTablet ? 600 : undefined,
          alignSelf: isTablet ? 'center' : 'stretch',
          borderColor: themed?.border || (isDark ? '#333' : '#e0e0e0'),
          backgroundColor: themed?.surface || (isDark ? '#1e1e1e' : '#ffffff'),
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

// Responsive Button Component
export function ResponsiveButton({ 
  title, 
  onPress, 
  style = {},
  textStyle = {},
  themed,
  isDark = false,
  size = 'medium' // small, medium, large
}) {
  const { width } = useWindowDimensions();
  const isTablet = width > 768;

  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          paddingVertical: isTablet ? 10 : 8,
          paddingHorizontal: isTablet ? 20 : 16,
          fontSize: isTablet ? 14 : 12,
        };
      case 'large':
        return {
          paddingVertical: isTablet ? 16 : 14,
          paddingHorizontal: isTablet ? 32 : 24,
          fontSize: isTablet ? 18 : 16,
        };
      default: // medium
        return {
          paddingVertical: isTablet ? 14 : 12,
          paddingHorizontal: isTablet ? 28 : 20,
          fontSize: isTablet ? 16 : 14,
        };
    }
  };

  const sizeStyles = getSizeStyles();

  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.primaryBtn,
        {
          backgroundColor: themed?.primary || '#4cdf20',
          paddingVertical: sizeStyles.paddingVertical,
          paddingHorizontal: sizeStyles.paddingHorizontal,
          borderRadius: isTablet ? 12 : 8,
        },
        style,
      ]}
    >
      <Text
        style={[
          styles.primaryBtnText,
          {
            fontSize: sizeStyles.fontSize,
            fontWeight: isTablet ? '700' : '600',
          },
          textStyle,
        ]}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );
}

// Responsive Input Component
export function ResponsiveInput({ 
  style = {},
  themed,
  isDark = false,
  ...props 
}) {
  const { width } = useWindowDimensions();
  const isTablet = width > 768;

  return (
    <TextInput
      style={[
        styles.input,
        {
          paddingVertical: isTablet ? 16 : 12,
          paddingHorizontal: isTablet ? 20 : 16,
          fontSize: isTablet ? 16 : 14,
          borderRadius: isTablet ? 12 : 8,
          borderColor: themed?.border || (isDark ? '#333' : '#e0e0e0'),
          backgroundColor: themed?.background || (isDark ? '#1e1e1e' : '#ffffff'),
          color: themed?.textPrimary || (isDark ? '#ffffff' : '#333'),
        },
        style,
      ]}
      placeholderTextColor={themed?.textSecondary || (isDark ? '#b0b0b0' : '#666')}
      {...props}
    />
  );
}

// Responsive Header Component
export function ResponsiveHeader({ 
  title, 
  subtitle,
  style = {},
  themed,
  isDark = false 
}) {
  const { width } = useWindowDimensions();
  const isTablet = width > 768;

  return (
    <View style={[{ marginBottom: isTablet ? 32 : 24 }, style]}>
      <ResponsiveText
        style={[
          styles.sectionTitle,
          {
            color: themed?.textPrimary || (isDark ? '#ffffff' : '#333'),
            marginBottom: subtitle ? (isTablet ? 8 : 6) : 0,
          },
        ]}
        baseSize={isTablet ? 24 : 20}
      >
        {title}
      </ResponsiveText>
      {subtitle && (
        <ResponsiveText
          style={{
            color: themed?.textSecondary || (isDark ? '#b0b0b0' : '#666'),
            lineHeight: isTablet ? 24 : 20,
          }}
          baseSize={isTablet ? 16 : 14}
        >
          {subtitle}
        </ResponsiveText>
      )}
    </View>
  );
}
