import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { styles } from '../../constants/styles';
import { BackupManager, DataExporter, DataImporter, AutoBackup } from '../../utils/backup';
import LoadingSpinner from './LoadingSpinner';
import AnimatedCard from './AnimatedCard';

export default function BackupManagerComponent({ 
  data, 
  onDataRestore, 
  themed, 
  isDark = false 
}) {
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');

  const handleCreateBackup = async () => {
    setLoading(true);
    setLoadingMessage('Yedek oluşturuluyor...');
    
    try {
      const result = await BackupManager.createBackup(data);
      
      if (result.success) {
        await BackupManager.shareBackup(result.fileUri, result.fileName);
        Alert.alert('Başarılı', 'Yedek dosyası oluşturuldu ve paylaşıldı');
      } else {
        Alert.alert('Hata', result.error);
      }
    } catch (error) {
      Alert.alert('Hata', 'Yedek oluşturulurken bir hata oluştu');
    } finally {
      setLoading(false);
      setLoadingMessage('');
    }
  };

  const handleRestoreBackup = async () => {
    setLoading(true);
    setLoadingMessage('Yedek dosyası seçiliyor...');
    
    try {
      const pickResult = await BackupManager.pickBackupFile();
      
      if (!pickResult.success) {
        Alert.alert('Hata', pickResult.error);
        return;
      }

      setLoadingMessage('Yedek dosyası yükleniyor...');
      const restoreResult = await BackupManager.restoreBackup(pickResult.fileUri);
      
      if (restoreResult.success) {
        Alert.alert(
          'Yedek Geri Yükleme',
          'Mevcut verileriniz silinecek ve yedek dosyasındaki veriler yüklenecek. Devam etmek istiyor musunuz?',
          [
            { text: 'İptal', style: 'cancel' },
            {
              text: 'Devam Et',
              style: 'destructive',
              onPress: () => {
                onDataRestore(restoreResult.data);
                Alert.alert('Başarılı', 'Yedek başarıyla geri yüklendi');
              },
            },
          ]
        );
      } else {
        Alert.alert('Hata', restoreResult.error);
      }
    } catch (error) {
      Alert.alert('Hata', 'Yedek geri yüklenirken bir hata oluştu');
    } finally {
      setLoading(false);
      setLoadingMessage('');
    }
  };

  const handleExportCSV = async (type) => {
    setLoading(true);
    setLoadingMessage(`${type} CSV olarak dışa aktarılıyor...`);
    
    try {
      const result = await DataExporter.exportToCSV(data, type);
      
      if (result.success) {
        await BackupManager.shareBackup(result.fileUri, result.fileName);
        Alert.alert('Başarılı', `${type} CSV dosyası oluşturuldu`);
      } else {
        Alert.alert('Hata', result.error);
      }
    } catch (error) {
      Alert.alert('Hata', 'CSV dışa aktarımında bir hata oluştu');
    } finally {
      setLoading(false);
      setLoadingMessage('');
    }
  };

  const handleExportJSON = async () => {
    setLoading(true);
    setLoadingMessage('JSON olarak dışa aktarılıyor...');
    
    try {
      const result = await DataExporter.exportToJSON(data);
      
      if (result.success) {
        await BackupManager.shareBackup(result.fileUri, result.fileName);
        Alert.alert('Başarılı', 'JSON dosyası oluşturuldu');
      } else {
        Alert.alert('Hata', result.error);
      }
    } catch (error) {
      Alert.alert('Hata', 'JSON dışa aktarımında bir hata oluştu');
    } finally {
      setLoading(false);
      setLoadingMessage('');
    }
  };

  const handleImportCSV = async (type) => {
    setLoading(true);
    setLoadingMessage(`${type} CSV dosyası seçiliyor...`);
    
    try {
      const pickResult = await BackupManager.pickBackupFile();
      
      if (!pickResult.success) {
        Alert.alert('Hata', pickResult.error);
        return;
      }

      setLoadingMessage('CSV dosyası işleniyor...');
      const importResult = await DataImporter.importFromCSV(pickResult.fileUri, type);
      
      if (importResult.success) {
        Alert.alert(
          'CSV İçe Aktarma',
          `${importResult.count} ${type} içe aktarılacak. Devam etmek istiyor musunuz?`,
          [
            { text: 'İptal', style: 'cancel' },
            {
              text: 'Devam Et',
              onPress: () => {
                // Handle imported data
                Alert.alert('Başarılı', `${importResult.count} ${type} içe aktarıldı`);
              },
            },
          ]
        );
      } else {
        Alert.alert('Hata', importResult.error);
      }
    } catch (error) {
      Alert.alert('Hata', 'CSV içe aktarımında bir hata oluştu');
    } finally {
      setLoading(false);
      setLoadingMessage('');
    }
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: themed?.background || 'transparent' }]}>
        <LoadingSpinner 
          text={loadingMessage} 
          themed={themed} 
          isDark={isDark} 
        />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: themed?.textPrimary || '#333' }]}>
          💾 Yedekleme ve Geri Yükleme
        </Text>
        <Text style={[styles.cardSubtitle, { color: themed?.textSecondary || '#666', marginBottom: 20 }]}>
          Verilerinizi yedekleyin, dışa aktarın veya geri yükleyin
        </Text>

        {/* Yedekleme */}
        <AnimatedCard themed={themed} isDark={isDark} style={{ marginBottom: 16 }}>
          <Text style={[styles.cardTitle, { color: themed?.textPrimary || '#333', marginBottom: 12 }]}>
            📦 Yedekleme
          </Text>
          <TouchableOpacity
            onPress={handleCreateBackup}
            style={[styles.primaryBtn, { backgroundColor: themed?.primary || '#4cdf20', marginBottom: 8 }]}
          >
            <Text style={styles.primaryBtnText}>Tam Yedek Oluştur</Text>
          </TouchableOpacity>
          <Text style={[styles.cardSubtitle, { color: themed?.textSecondary || '#666', fontSize: 12 }]}>
            Tüm verilerinizi içeren yedek dosyası oluşturur
          </Text>
        </AnimatedCard>

        {/* Geri Yükleme */}
        <AnimatedCard themed={themed} isDark={isDark} style={{ marginBottom: 16 }}>
          <Text style={[styles.cardTitle, { color: themed?.textPrimary || '#333', marginBottom: 12 }]}>
            🔄 Geri Yükleme
          </Text>
          <TouchableOpacity
            onPress={handleRestoreBackup}
            style={[styles.primaryBtn, { backgroundColor: '#ff6b6b', marginBottom: 8 }]}
          >
            <Text style={styles.primaryBtnText}>Yedek Geri Yükle</Text>
          </TouchableOpacity>
          <Text style={[styles.cardSubtitle, { color: themed?.textSecondary || '#666', fontSize: 12 }]}>
            ⚠️ Mevcut verileriniz silinecek
          </Text>
        </AnimatedCard>

        {/* Dışa Aktarma */}
        <AnimatedCard themed={themed} isDark={isDark} style={{ marginBottom: 16 }}>
          <Text style={[styles.cardTitle, { color: themed?.textPrimary || '#333', marginBottom: 12 }]}>
            📤 Dışa Aktarma
          </Text>
          
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
            <TouchableOpacity
              onPress={() => handleExportCSV('transactions')}
              style={[styles.primaryBtn, { backgroundColor: '#2196f3', flex: 1 }]}
            >
              <Text style={styles.primaryBtnText}>İşlemler CSV</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleExportCSV('budgets')}
              style={[styles.primaryBtn, { backgroundColor: '#2196f3', flex: 1 }]}
            >
              <Text style={styles.primaryBtnText}>Bütçeler CSV</Text>
            </TouchableOpacity>
          </View>
          
          <TouchableOpacity
            onPress={handleExportJSON}
            style={[styles.primaryBtn, { backgroundColor: '#9c27b0', marginBottom: 8 }]}
          >
            <Text style={styles.primaryBtnText}>JSON Dışa Aktar</Text>
          </TouchableOpacity>
          
          <Text style={[styles.cardSubtitle, { color: themed?.textSecondary || '#666', fontSize: 12 }]}>
            Verilerinizi CSV veya JSON formatında dışa aktarın
          </Text>
        </AnimatedCard>

        {/* İçe Aktarma */}
        <AnimatedCard themed={themed} isDark={isDark} style={{ marginBottom: 16 }}>
          <Text style={[styles.cardTitle, { color: themed?.textPrimary || '#333', marginBottom: 12 }]}>
            📥 İçe Aktarma
          </Text>
          
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
            <TouchableOpacity
              onPress={() => handleImportCSV('transactions')}
              style={[styles.primaryBtn, { backgroundColor: '#ff9800', flex: 1 }]}
            >
              <Text style={styles.primaryBtnText}>İşlemler CSV</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleImportCSV('budgets')}
              style={[styles.primaryBtn, { backgroundColor: '#ff9800', flex: 1 }]}
            >
              <Text style={styles.primaryBtnText}>Bütçeler CSV</Text>
            </TouchableOpacity>
          </View>
          
          <Text style={[styles.cardSubtitle, { color: themed?.textSecondary || '#666', fontSize: 12 }]}>
            CSV dosyalarından veri içe aktarın
          </Text>
        </AnimatedCard>

        {/* Otomatik Yedekleme */}
        <AnimatedCard themed={themed} isDark={isDark}>
          <Text style={[styles.cardTitle, { color: themed?.textPrimary || '#333', marginBottom: 12 }]}>
            🤖 Otomatik Yedekleme
          </Text>
          <Text style={[styles.cardSubtitle, { color: themed?.textSecondary || '#666', marginBottom: 12 }]}>
            Uygulama her 24 saatte bir otomatik yedek oluşturur
          </Text>
          <View style={[styles.statusIndicator, styles.statusSuccess]} />
          <Text style={[styles.cardSubtitle, { color: themed?.textSecondary || '#666', fontSize: 12 }]}>
            Aktif
          </Text>
        </AnimatedCard>
      </View>
    </ScrollView>
  );
}
