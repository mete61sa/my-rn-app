import React from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { styles } from '../constants/styles';

export default function ErrorBoundary({ 
  error, 
  onRetry, 
  themed, 
  isDark = false,
  title = 'Bir Hata Oluştu',
  message = 'Üzgünüz, beklenmeyen bir hata oluştu.',
  retryText = 'Tekrar Dene'
}) {
  const handleRetry = () => {
    if (onRetry) {
      onRetry();
    } else {
      Alert.alert('Hata', 'Tekrar denemek için uygulamayı yeniden başlatın.');
    }
  };

  return (
    <View style={[styles.errorContainer, { backgroundColor: themed?.background || 'transparent' }]}>
      <Text style={[styles.errorIcon, { color: themed?.error || '#ff6b6b' }]}>⚠️</Text>
      <Text style={[styles.sectionTitle, { color: themed?.textPrimary || '#333', textAlign: 'center' }]}>
        {title}
      </Text>
      <Text style={[styles.errorText, { color: themed?.textSecondary || '#666' }]}>
        {message}
      </Text>
      {error && __DEV__ && (
        <Text style={[styles.errorText, { color: themed?.error || '#ff6b6b', fontSize: 12, marginTop: 8 }]}>
          {error.toString()}
        </Text>
      )}
      <TouchableOpacity
        onPress={handleRetry}
        style={[styles.primaryBtn, { backgroundColor: themed?.primary || '#4cdf20', marginTop: 20 }]}
      >
        <Text style={styles.primaryBtnText}>{retryText}</Text>
      </TouchableOpacity>
    </View>
  );
}

// Network Error Component
export function NetworkError({ onRetry, themed, isDark = false }) {
  return (
    <ErrorBoundary
      error={null}
      onRetry={onRetry}
      themed={themed}
      isDark={isDark}
      title="Bağlantı Hatası"
      message="İnternet bağlantınızı kontrol edin ve tekrar deneyin."
      retryText="Tekrar Dene"
    />
  );
}

// Empty State Component
export function EmptyState({ 
  icon = '📊', 
  title = 'Veri Bulunamadı', 
  message = 'Henüz veri eklenmemiş.',
  actionText = 'Veri Ekle',
  onAction,
  themed,
  isDark = false 
}) {
  return (
    <View style={[styles.errorContainer, { backgroundColor: themed?.background || 'transparent' }]}>
      <Text style={[styles.errorIcon, { color: themed?.textSecondary || '#666' }]}>{icon}</Text>
      <Text style={[styles.sectionTitle, { color: themed?.textPrimary || '#333', textAlign: 'center' }]}>
        {title}
      </Text>
      <Text style={[styles.errorText, { color: themed?.textSecondary || '#666' }]}>
        {message}
      </Text>
      {onAction && (
        <TouchableOpacity
          onPress={onAction}
          style={[styles.primaryBtn, { backgroundColor: themed?.primary || '#4cdf20', marginTop: 20 }]}
        >
          <Text style={styles.primaryBtnText}>{actionText}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
