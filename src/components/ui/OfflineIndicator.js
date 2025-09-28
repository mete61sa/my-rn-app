import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Animated } from 'react-native';
import { styles } from '../constants/styles';
import { OfflineManager, getOfflineStatus } from '../utils/offline';

export default function OfflineIndicator({ 
  themed, 
  isDark = false,
  position = 'top', // 'top', 'bottom', 'floating'
  style = {} 
}) {
  const [status, setStatus] = useState(getOfflineStatus());
  const [showDetails, setShowDetails] = useState(false);
  const slideAnim = useState(new Animated.Value(0))[0];

  useEffect(() => {
    const offlineManager = OfflineManager.getInstance();
    const unsubscribe = offlineManager.addListener((newStatus) => {
      setStatus(newStatus);
      
      // Animate in/out
      Animated.timing(slideAnim, {
        toValue: newStatus.isOnline ? 0 : 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });

    return unsubscribe;
  }, [slideAnim]);

  const handleRetry = async () => {
    const offlineManager = OfflineManager.getInstance();
    await offlineManager.processQueue();
  };

  const handleClearQueue = async () => {
    const offlineManager = OfflineManager.getInstance();
    await offlineManager.clearQueue();
    setStatus(getOfflineStatus());
  };

  const getPositionStyle = () => {
    switch (position) {
      case 'top':
        return {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 1000,
        };
      case 'bottom':
        return {
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 1000,
        };
      case 'floating':
        return {
          position: 'absolute',
          top: 60,
          right: 16,
          zIndex: 1000,
        };
      default:
        return {};
    }
  };

  if (status.isOnline && status.queueLength === 0) {
    return null;
  }

  return (
    <Animated.View
      style={[
        {
          backgroundColor: status.isOnline ? '#4cdf20' : '#ff6b6b',
          paddingHorizontal: 16,
          paddingVertical: 8,
          transform: [
            {
              translateY: slideAnim.interpolate({
                inputRange: [0, 1],
                outputRange: position === 'top' ? [-50, 0] : [50, 0],
              }),
            },
          ],
        },
        getPositionStyle(),
        style,
      ]}
    >
      <TouchableOpacity
        onPress={() => setShowDetails(!showDetails)}
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <Text style={{ color: '#fff', fontSize: 14, fontWeight: '600', marginRight: 8 }}>
            {status.isOnline ? '🔄' : '📡'}
          </Text>
          <Text style={{ color: '#fff', fontSize: 14, fontWeight: '600', flex: 1 }}>
            {status.isOnline 
              ? `${status.queueLength} değişiklik senkronize ediliyor...`
              : 'İnternet bağlantısı yok'
            }
          </Text>
        </View>
        <Text style={{ color: '#fff', fontSize: 12 }}>
          {showDetails ? '▲' : '▼'}
        </Text>
      </TouchableOpacity>

      {showDetails && (
        <View style={{ marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.3)' }}>
          <Text style={{ color: '#fff', fontSize: 12, marginBottom: 8 }}>
            {status.isOnline 
              ? 'Değişiklikler sunucuya gönderiliyor...'
              : 'Bağlantı kurulduğunda değişiklikler otomatik senkronize edilecek.'
            }
          </Text>
          
          {status.queueLength > 0 && (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                onPress={handleRetry}
                style={{
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 6,
                }}
              >
                <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>
                  Tekrar Dene
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                onPress={handleClearQueue}
                style={{
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 6,
                }}
              >
                <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>
                  Temizle
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </Animated.View>
  );
}

// Offline Banner Component
export function OfflineBanner({ themed, isDark = false }) {
  const [status, setStatus] = useState(getOfflineStatus());

  useEffect(() => {
    const offlineManager = OfflineManager.getInstance();
    const unsubscribe = offlineManager.addListener(setStatus);
    return unsubscribe;
  }, []);

  if (status.isOnline) return null;

  return (
    <View
      style={{
        backgroundColor: isDark ? '#2a2a2a' : '#f5f5f5',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: themed?.border || (isDark ? '#333' : '#e0e0e0'),
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ fontSize: 20, marginRight: 12 }}>📡</Text>
        <View style={{ flex: 1 }}>
          <Text style={{ 
            color: themed?.textPrimary || (isDark ? '#ffffff' : '#333'),
            fontSize: 16,
            fontWeight: '600',
            marginBottom: 4
          }}>
            Çevrimdışı Mod
          </Text>
          <Text style={{ 
            color: themed?.textSecondary || (isDark ? '#b0b0b0' : '#666'),
            fontSize: 14
          }}>
            İnternet bağlantınız yok. Değişiklikler yerel olarak kaydediliyor.
          </Text>
        </View>
      </View>
    </View>
  );
}

// Offline Status Badge
export function OfflineStatusBadge({ themed, isDark = false, size = 'small' }) {
  const [status, setStatus] = useState(getOfflineStatus());

  useEffect(() => {
    const offlineManager = OfflineManager.getInstance();
    const unsubscribe = offlineManager.addListener(setStatus);
    return unsubscribe;
  }, []);

  const getSizeStyles = () => {
    switch (size) {
      case 'large':
        return { width: 12, height: 12, borderRadius: 6 };
      case 'medium':
        return { width: 8, height: 8, borderRadius: 4 };
      default:
        return { width: 6, height: 6, borderRadius: 3 };
    }
  };

  return (
    <View
      style={[
        getSizeStyles(),
        {
          backgroundColor: status.isOnline ? '#4cdf20' : '#ff6b6b',
          marginLeft: 8,
        },
      ]}
    />
  );
}
