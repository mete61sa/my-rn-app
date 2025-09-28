// Dosya Import Yöneticisi
// CSV/OFX dosya import ve işlem kategorileme

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Alert, ScrollView, Modal } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { styles } from '../../constants/styles';
import { useLanguage } from '../../context/AppContext';

export default function FileImportManager({
  imports = [],
  categories = [],
  onImportFile,
  onPreviewImport,
  themed,
  isDark
}) {
  const { t } = useLanguage();
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [isImporting, setIsImporting] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);

  const supportedFileTypes = [
    { type: 'csv', label: 'CSV Dosyası', icon: '📊', description: 'Virgülle ayrılmış değerler' },
    { type: 'ofx', label: 'OFX Dosyası', icon: '🏦', description: 'Open Financial Exchange' },
    { type: 'qif', label: 'QIF Dosyası', icon: '💳', description: 'Quicken Interchange Format' }
  ];

  const handleSelectFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'application/vnd.ms-excel', 'application/x-ofx', 'application/qif'],
        copyToCacheDirectory: true
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        setSelectedFile(file);
        
        // Dosya türünü belirle
        const fileType = getFileType(file.name);
        if (!fileType) {
          Alert.alert('Hata', 'Desteklenmeyen dosya türü');
          return;
        }

        // Dosyayı oku ve önizle
        await previewFile(file, fileType);
      }
    } catch (error) {
      console.error('Dosya seçme hatası:', error);
      Alert.alert('Hata', 'Dosya seçilirken bir hata oluştu');
    }
  };

  const getFileType = (fileName) => {
    const extension = fileName.split('.').pop().toLowerCase();
    switch (extension) {
      case 'csv':
        return 'csv';
      case 'ofx':
        return 'ofx';
      case 'qif':
        return 'qif';
      default:
        return null;
    }
  };

  const previewFile = async (file, fileType) => {
    try {
      const fileContent = await FileSystem.readAsStringAsync(file.uri);
      const preview = await onPreviewImport(fileContent, fileType);
      setPreviewData({
        file,
        fileType,
        content: fileContent,
        preview
      });
      setShowPreviewModal(true);
    } catch (error) {
      console.error('Dosya okuma hatası:', error);
      Alert.alert('Hata', 'Dosya okunurken bir hata oluştu');
    }
  };

  const handleImportFile = async () => {
    if (!previewData) return;

    setIsImporting(true);
    try {
      await onImportFile(previewData.content, previewData.fileType);
      setShowPreviewModal(false);
      setPreviewData(null);
      setSelectedFile(null);
      Alert.alert('Başarılı', 'Dosya başarıyla import edildi');
    } catch (error) {
      Alert.alert('Hata', error.message);
    } finally {
      setIsImporting(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatImportDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('tr-TR') + ' ' + new Date(dateString).toLocaleTimeString('tr-TR');
  };

  const getImportStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return '#4CAF50';
      case 'processing':
        return '#FF9800';
      case 'error':
        return '#F44336';
      default:
        return '#9E9E9E';
    }
  };

  const getImportStatusText = (status) => {
    switch (status) {
      case 'completed':
        return 'Tamamlandı';
      case 'processing':
        return 'İşleniyor';
      case 'error':
        return 'Hatalı';
      default:
        return 'Bilinmiyor';
    }
  };

  return (
    <View style={{ flex: 1 }}>
      {/* Başlık */}
      <Text style={[styles.sectionTitle, { color: themed.text, fontSize: 20, fontWeight: '700', marginBottom: 16 }]}>
        Dosya Import
      </Text>

      {/* Desteklenen Dosya Türleri */}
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
          Desteklenen Dosya Türleri
        </Text>
        <View style={{ gap: 8 }}>
          {supportedFileTypes.map((fileType) => (
            <View key={fileType.type} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ fontSize: 20, marginRight: 8 }}>{fileType.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: themed.text, fontSize: 14, fontWeight: '600' }]}>
                  {fileType.label}
                </Text>
                <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                  {fileType.description}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Dosya Seçme */}
      <TouchableOpacity
        onPress={handleSelectFile}
        style={[
          styles.primaryBtn,
          {
            backgroundColor: themed.primary,
            padding: 16,
            borderRadius: 12,
            marginBottom: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center'
          }
        ]}
      >
        <Text style={{ fontSize: 20, marginRight: 8 }}>📁</Text>
        <Text style={[styles.primaryBtnText, { fontSize: 16, fontWeight: '600' }]}>
          Dosya Seç
        </Text>
      </TouchableOpacity>

      {/* Seçili Dosya Bilgisi */}
      {selectedFile && (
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
          <Text style={[styles.cardTitle, { color: themed.text, fontSize: 16, fontWeight: '600', marginBottom: 8 }]}>
            Seçili Dosya
          </Text>
          <View style={{ gap: 4 }}>
            <Text style={[styles.cardSubtitle, { color: themed.text, fontSize: 14 }]}>
              📄 {selectedFile.name}
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
              Boyut: {formatFileSize(selectedFile.size)}
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
              Tür: {getFileType(selectedFile.name)?.toUpperCase()}
            </Text>
          </View>
        </View>
      )}

      {/* Import Geçmişi */}
      <View>
        <Text style={[styles.sectionTitle, { color: themed.text, fontSize: 16, fontWeight: '600', marginBottom: 12 }]}>
          Import Geçmişi
        </Text>
        
        {imports.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 20 }}>
            <Text style={[styles.emptyText, { color: themed.textSecondary, fontSize: 14, textAlign: 'center' }]}>
              Henüz import edilmiş dosya yok
            </Text>
          </View>
        ) : (
          <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false}>
            <View style={{ gap: 8 }}>
              {imports.slice(0, 10).map((importRecord) => (
                <View
                  key={importRecord.id}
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
                        {importRecord.fileType?.toUpperCase()} Import
                      </Text>
                      <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                        {importRecord.count} işlem • {formatImportDate(importRecord.date)}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 2 }}>
                        <View
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: 3,
                            backgroundColor: getImportStatusColor(importRecord.status),
                            marginRight: 4
                          }}
                        />
                        <Text style={[styles.cardSubtitle, { 
                          color: getImportStatusColor(importRecord.status), 
                          fontSize: 12, 
                          fontWeight: '600' 
                        }]}>
                          {getImportStatusText(importRecord.status)}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
        )}
      </View>

      {/* Önizleme Modalı */}
      <Modal
        visible={showPreviewModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowPreviewModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: themed.background }}>
          {/* Modal Başlığı */}
          <View
            style={[
              styles.modalHeader,
              {
                backgroundColor: themed.card,
                borderBottomColor: themed.border,
                borderBottomWidth: 1,
                paddingHorizontal: 16,
                paddingVertical: 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between'
              }
            ]}
          >
            <Text style={[styles.modalTitle, { color: themed.text, fontSize: 18, fontWeight: '600' }]}>
              Import Önizleme
            </Text>
            <TouchableOpacity onPress={() => setShowPreviewModal(false)} style={{ padding: 8 }}>
              <Text style={[styles.closeButton, { color: themed.textSecondary, fontSize: 16 }]}>İptal</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={{ flex: 1, padding: 16 }}>
            {previewData && (
              <View style={{ gap: 16 }}>
                {/* Dosya Bilgileri */}
                <View
                  style={[
                    styles.cardRow,
                    {
                      borderColor: themed.border,
                      borderWidth: 1,
                      borderRadius: 12,
                      padding: 16,
                      backgroundColor: themed.card
                    }
                  ]}
                >
                  <Text style={[styles.cardTitle, { color: themed.text, fontSize: 16, fontWeight: '600', marginBottom: 8 }]}>
                    Dosya Bilgileri
                  </Text>
                  <View style={{ gap: 4 }}>
                    <Text style={[styles.cardSubtitle, { color: themed.text, fontSize: 14 }]}>
                      📄 {previewData.file.name}
                    </Text>
                    <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                      Boyut: {formatFileSize(previewData.file.size)}
                    </Text>
                    <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                      Tür: {previewData.fileType.toUpperCase()}
                    </Text>
                  </View>
                </View>

                {/* Önizleme İstatistikleri */}
                {previewData.preview && (
                  <View
                    style={[
                      styles.cardRow,
                      {
                        borderColor: themed.border,
                        borderWidth: 1,
                        borderRadius: 12,
                        padding: 16,
                        backgroundColor: themed.card
                      }
                    ]}
                  >
                    <Text style={[styles.cardTitle, { color: themed.text, fontSize: 16, fontWeight: '600', marginBottom: 8 }]}>
                      İstatistikler
                    </Text>
                    <View style={{ gap: 4 }}>
                      <Text style={[styles.cardSubtitle, { color: themed.text, fontSize: 14 }]}>
                        📊 Toplam İşlem: {previewData.preview.totalTransactions}
                      </Text>
                      <Text style={[styles.cardSubtitle, { color: themed.text, fontSize: 14 }]}>
                        💰 Toplam Tutar: {previewData.preview.totalAmount} TL
                      </Text>
                      <Text style={[styles.cardSubtitle, { color: themed.text, fontSize: 14 }]}>
                        📅 Tarih Aralığı: {previewData.preview.dateRange}
                      </Text>
                    </View>
                  </View>
                )}

                {/* Örnek İşlemler */}
                {previewData.preview && previewData.preview.sampleTransactions && (
                  <View
                    style={[
                      styles.cardRow,
                      {
                        borderColor: themed.border,
                        borderWidth: 1,
                        borderRadius: 12,
                        padding: 16,
                        backgroundColor: themed.card
                      }
                    ]}
                  >
                    <Text style={[styles.cardTitle, { color: themed.text, fontSize: 16, fontWeight: '600', marginBottom: 8 }]}>
                      Örnek İşlemler
                    </Text>
                    <View style={{ gap: 6 }}>
                      {previewData.preview.sampleTransactions.slice(0, 5).map((transaction, index) => (
                        <View key={index} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.cardSubtitle, { color: themed.text, fontSize: 12 }]}>
                              {transaction.description}
                            </Text>
                            <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 10 }]}>
                              {transaction.date} • {transaction.category}
                            </Text>
                          </View>
                          <Text style={[styles.cardSubtitle, { 
                            color: transaction.amount >= 0 ? '#4CAF50' : '#F44336', 
                            fontSize: 12, 
                            fontWeight: '600' 
                          }]}>
                            {transaction.amount >= 0 ? '+' : ''}{transaction.amount} TL
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {/* Import Butonu */}
                <TouchableOpacity
                  onPress={handleImportFile}
                  disabled={isImporting}
                  style={[
                    styles.primaryBtn,
                    {
                      backgroundColor: isImporting ? '#9E9E9E' : '#4CAF50',
                      padding: 16,
                      borderRadius: 12
                    }
                  ]}
                >
                  <Text style={[styles.primaryBtnText, { color: '#FFFFFF', fontSize: 16, fontWeight: '600' }]}>
                    {isImporting ? 'Import Ediliyor...' : 'Import Et'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
