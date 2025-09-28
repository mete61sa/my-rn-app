// Otomatik Senkronizasyon Yöneticisi
// Periyodik işlem senkronizasyonu ve arka plan görevleri

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Switch, Alert } from 'react-native';
import { styles } from '../../constants/styles';
import { useLanguage } from '../../context/AppContext';

export default function AutoSyncManager({
  connections = [],
  onSyncAll,
  onSyncConnection,
  themed,
  isDark
}) {
  const { t } = useLanguage();
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(false);
  const [syncInterval, setSyncInterval] = useState(30); // dakika
  const [lastSync, setLastSync] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncHistory, setSyncHistory] = useState([]);
  const intervalRef = useRef(null);

  // Otomatik senkronizasyon ayarlarını yükle
  useEffect(() => {
    loadAutoSyncSettings();
  }, []);

  // Otomatik senkronizasyonu başlat/durdur
  useEffect(() => {
    if (autoSyncEnabled && connections.length > 0) {
      startAutoSync();
    } else {
      stopAutoSync();
    }

    return () => stopAutoSync();
  }, [autoSyncEnabled, syncInterval, connections.length]);

  const loadAutoSyncSettings = async () => {
    try {
      // AsyncStorage'dan ayarları yükle
      const settings = await AsyncStorage.getItem('auto_sync_settings');
      if (settings) {
        const parsed = JSON.parse(settings);
        setAutoSyncEnabled(parsed.enabled || false);
        setSyncInterval(parsed.interval || 30);
        setLastSync(parsed.lastSync || null);
        setSyncHistory(parsed.history || []);
      }
    } catch (error) {
      console.error('Otomatik senkronizasyon ayarları yüklenirken hata:', error);
    }
  };

  const saveAutoSyncSettings = async () => {
    try {
      const settings = {
        enabled: autoSyncEnabled,
        interval: syncInterval,
        lastSync,
        history: syncHistory.slice(-10) // Son 10 kaydı sakla
      };
      await AsyncStorage.setItem('auto_sync_settings', JSON.stringify(settings));
    } catch (error) {
      console.error('Otomatik senkronizasyon ayarları kaydedilirken hata:', error);
    }
  };

  const startAutoSync = () => {
    stopAutoSync(); // Önceki interval'ı temizle
    
    intervalRef.current = setInterval(async () => {
      if (connections.length > 0 && !isSyncing) {
        await performAutoSync();
      }
    }, syncInterval * 60 * 1000); // dakika -> milisaniye
  };

  const stopAutoSync = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const performAutoSync = async () => {
    setIsSyncing(true);
    const syncStartTime = new Date().toISOString();
    
    try {
      const results = await onSyncAll();
      
      const syncRecord = {
        id: `sync_${Date.now()}`,
        startTime: syncStartTime,
        endTime: new Date().toISOString(),
        success: true,
        results: results,
        connectionCount: connections.length
      };

      setSyncHistory(prev => [syncRecord, ...prev.slice(0, 9)]);
      setLastSync(syncStartTime);
      
      console.log('Otomatik senkronizasyon tamamlandı:', syncRecord);
    } catch (error) {
      const syncRecord = {
        id: `sync_${Date.now()}`,
        startTime: syncStartTime,
        endTime: new Date().toISOString(),
        success: false,
        error: error.message,
        connectionCount: connections.length
      };

      setSyncHistory(prev => [syncRecord, ...prev.slice(0, 9)]);
      
      console.error('Otomatik senkronizasyon hatası:', error);
    } finally {
      setIsSyncing(false);
      await saveAutoSyncSettings();
    }
  };

  const handleManualSync = async () => {
    if (isSyncing) return;
    
    Alert.alert(
      'Manuel Senkronizasyon',
      'Tüm banka bağlantılarından işlemleri senkronize etmek istediğinizden emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Senkronize Et',
          onPress: async () => {
            await performAutoSync();
            Alert.alert('Başarılı', 'Senkronizasyon tamamlandı');
          }
        }
      ]
    );
  };

  const handleIntervalChange = (newInterval) => {
    setSyncInterval(newInterval);
    saveAutoSyncSettings();
  };

  const formatLastSync = (dateString) => {
    if (!dateString) return 'Henüz senkronize edilmedi';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    
    if (diffMins < 1) return 'Az önce';
    if (diffMins < 60) return `${diffMins} dakika önce`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} saat önce`;
    
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} gün önce`;
  };

  const getSyncStatusColor = (success) => {
    return success ? '#4CAF50' : '#F44336';
  };

  const getSyncStatusText = (success) => {
    return success ? 'Başarılı' : 'Hatalı';
  };

  return (
    <View style={{ flex: 1 }}>
      {/* Başlık */}
      <Text style={[styles.sectionTitle, { color: themed.text, fontSize: 20, fontWeight: '700', marginBottom: 16 }]}>
        Otomatik Senkronizasyon
      </Text>

      {/* Ana Kontrol */}
      <View
        style={[
          styles.cardRow,
          {
            borderColor: themed.border,
            borderWidth: 1,
            borderRadius: 12,
            padding: 16,
            backgroundColor: themed.card,
            marginBottom: 16
          }
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.text, fontSize: 16, fontWeight: '600' }]}>
              Otomatik Senkronizasyon
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12, marginTop: 4 }]}>
              {autoSyncEnabled 
                ? `Her ${syncInterval} dakikada bir senkronize eder`
                : 'Otomatik senkronizasyon kapalı'
              }
            </Text>
          </View>
          <Switch
            value={autoSyncEnabled}
            onValueChange={(value) => {
              setAutoSyncEnabled(value);
              saveAutoSyncSettings();
            }}
            trackColor={{ false: '#767577', true: themed.primary }}
            thumbColor={autoSyncEnabled ? '#FFFFFF' : '#f4f3f4'}
          />
        </View>
      </View>

      {/* Senkronizasyon Aralığı */}
      {autoSyncEnabled && (
        <View
          style={[
            styles.cardRow,
            {
              borderColor: themed.border,
              borderWidth: 1,
              borderRadius: 12,
              padding: 16,
              backgroundColor: themed.card,
              marginBottom: 16
            }
          ]}
        >
          <Text style={[styles.cardTitle, { color: themed.text, fontSize: 16, fontWeight: '600', marginBottom: 12 }]}>
            Senkronizasyon Aralığı
          </Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[15, 30, 60, 120].map((interval) => (
              <TouchableOpacity
                key={interval}
                onPress={() => handleIntervalChange(interval)}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  paddingHorizontal: 12,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: syncInterval === interval ? themed.primary : themed.border,
                  backgroundColor: syncInterval === interval ? themed.primary : 'transparent',
                  alignItems: 'center'
                }}
              >
                <Text style={{
                  color: syncInterval === interval ? '#000' : themed.text,
                  fontSize: 12,
                  fontWeight: '600'
                }}>
                  {interval} dk
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Durum Bilgisi */}
      <View
        style={[
          styles.cardRow,
          {
            borderColor: themed.border,
            borderWidth: 1,
            borderRadius: 12,
            padding: 16,
            backgroundColor: themed.card,
            marginBottom: 16
          }
        ]}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <Text style={[styles.cardTitle, { color: themed.text, fontSize: 16, fontWeight: '600' }]}>
            Durum
          </Text>
          {isSyncing && (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: '#FF9800',
                  marginRight: 6
                }}
              />
              <Text style={[styles.cardSubtitle, { color: '#FF9800', fontSize: 12, fontWeight: '600' }]}>
                Senkronize Ediliyor
              </Text>
            </View>
          )}
        </View>
        
        <View style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
              Son Senkronizasyon:
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.text, fontSize: 12 }]}>
              {formatLastSync(lastSync)}
            </Text>
          </View>
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
              Aktif Bağlantı:
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.text, fontSize: 12 }]}>
              {connections.filter(c => c.status === 'connected').length}
            </Text>
          </View>
        </View>
      </View>

      {/* Manuel Senkronizasyon */}
      <TouchableOpacity
        onPress={handleManualSync}
        disabled={isSyncing || connections.length === 0}
        style={[
          styles.primaryBtn,
          {
            backgroundColor: isSyncing || connections.length === 0 ? '#9E9E9E' : '#4CAF50',
            padding: 16,
            borderRadius: 12,
            marginBottom: 16
          }
        ]}
      >
        <Text style={[styles.primaryBtnText, { color: '#FFFFFF', fontSize: 16, fontWeight: '600' }]}>
          {isSyncing ? 'Senkronize Ediliyor...' : 'Manuel Senkronizasyon'}
        </Text>
      </TouchableOpacity>

      {/* Senkronizasyon Geçmişi */}
      {syncHistory.length > 0 && (
        <View>
          <Text style={[styles.sectionTitle, { color: themed.text, fontSize: 16, fontWeight: '600', marginBottom: 12 }]}>
            Son Senkronizasyonlar
          </Text>
          <View style={{ gap: 8 }}>
            {syncHistory.slice(0, 5).map((record) => (
              <View
                key={record.id}
                style={[
                  styles.cardRow,
                  {
                    borderColor: themed.border,
                    borderWidth: 1,
                    borderRadius: 8,
                    padding: 12,
                    backgroundColor: themed.card
                  }
                ]}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.cardTitle, { color: themed.text, fontSize: 14, fontWeight: '600' }]}>
                      {new Date(record.startTime).toLocaleString('tr-TR')}
                    </Text>
                    <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                      {record.connectionCount} bağlantı
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 2 }}>
                      <View
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: getSyncStatusColor(record.success),
                          marginRight: 4
                        }}
                      />
                      <Text style={[styles.cardSubtitle, { 
                        color: getSyncStatusColor(record.success), 
                        fontSize: 12, 
                        fontWeight: '600' 
                      }]}>
                        {getSyncStatusText(record.success)}
                      </Text>
                    </View>
                    {record.error && (
                      <Text style={[styles.cardSubtitle, { color: '#F44336', fontSize: 10 }]}>
                        {record.error}
                      </Text>
                    )}
                  </View>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}
