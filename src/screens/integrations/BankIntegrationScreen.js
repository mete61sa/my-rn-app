// Banka Bağlantı Ekranı
// Tüm banka bağlantı özelliklerini bir araya getiren ana ekran

import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/AppContext';
import { styles } from '../../constants/styles';
import bankIntegration from '../../utils/integrations/BankIntegration';
import BankConnectionManager from '../../components/charts/BankConnectionManager';
import AutoSyncManager from '../../components/charts/AutoSyncManager';
import BankRulesManager from '../../components/charts/BankRulesManager';
import FileImportManager from '../../components/charts/FileImportManager';

export default function BankIntegrationScreen({ themed, isDark }) {
  const { t } = useLanguage();
  const { addTransaction, categories } = useApp();
  const [activeTab, setActiveTab] = useState('connections');
  const [connections, setConnections] = useState([]);
  const [rules, setRules] = useState([]);
  const [imports, setImports] = useState([]);
  const [stats, setStats] = useState({});
  const [isLoading, setIsLoading] = useState(true);

  const tabs = [
    { id: 'connections', label: 'Bağlantılar', icon: '🏦' },
    { id: 'sync', label: 'Senkronizasyon', icon: '🔄' },
    { id: 'rules', label: 'Kurallar', icon: '⚙️' },
    { id: 'import', label: 'Import', icon: '📁' }
  ];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      await bankIntegration.loadData();
      setConnections(bankIntegration.getConnections());
      setRules(bankIntegration.getRules());
      setImports(bankIntegration.getImports());
      setStats(bankIntegration.getStats());
    } catch (error) {
      console.error('Banka bağlantı verileri yüklenirken hata:', error);
      Alert.alert('Hata', 'Veriler yüklenirken bir hata oluştu');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConnectBank = async (bankId, credentials) => {
    try {
      const connection = await bankIntegration.connectBank(bankId, credentials);
      setConnections(bankIntegration.getConnections());
      setStats(bankIntegration.getStats());
      return connection;
    } catch (error) {
      throw error;
    }
  };

  const handleDisconnectBank = async (connectionId) => {
    try {
      await bankIntegration.disconnectBank(connectionId);
      setConnections(bankIntegration.getConnections());
      setStats(bankIntegration.getStats());
    } catch (error) {
      throw error;
    }
  };

  const handleSyncTransactions = async (connectionId) => {
    try {
      const result = await bankIntegration.syncTransactions(connectionId);
      
      // Import edilen işlemleri ana uygulamaya ekle
      if (result.transactions && result.transactions.length > 0) {
        for (const transaction of result.transactions) {
          addTransaction({
            type: transaction.amount >= 0 ? 'Gelir' : 'Gider',
            amountTRY: Math.abs(transaction.amount),
            description: transaction.description,
            category: transaction.category,
            date: transaction.date,
            accountId: transaction.accountId
          });
        }
      }
      
      setConnections(bankIntegration.getConnections());
      setImports(bankIntegration.getImports());
      setStats(bankIntegration.getStats());
      return result;
    } catch (error) {
      throw error;
    }
  };

  const handleRefreshConnections = async () => {
    try {
      const results = await bankIntegration.refreshAllConnections();
      
      // Başarılı import edilen işlemleri ana uygulamaya ekle
      for (const result of results) {
        if (result.success && result.result.transactions) {
          for (const transaction of result.result.transactions) {
            addTransaction({
              type: transaction.amount >= 0 ? 'Gelir' : 'Gider',
              amountTRY: Math.abs(transaction.amount),
              description: transaction.description,
              category: transaction.category,
              date: transaction.date,
              accountId: transaction.accountId
            });
          }
        }
      }
      
      setConnections(bankIntegration.getConnections());
      setImports(bankIntegration.getImports());
      setStats(bankIntegration.getStats());
      return results;
    } catch (error) {
      throw error;
    }
  };

  const handleAddRule = async (rule) => {
    try {
      const newRule = await bankIntegration.addRule(rule);
      setRules(bankIntegration.getRules());
      return newRule;
    } catch (error) {
      throw error;
    }
  };

  const handleUpdateRule = async (ruleId, updates) => {
    try {
      const updatedRule = await bankIntegration.updateRule(ruleId, updates);
      setRules(bankIntegration.getRules());
      return updatedRule;
    } catch (error) {
      throw error;
    }
  };

  const handleDeleteRule = async (ruleId) => {
    try {
      await bankIntegration.deleteRule(ruleId);
      setRules(bankIntegration.getRules());
    } catch (error) {
      throw error;
    }
  };

  const handleTestRule = async (rule) => {
    try {
      // Mock test - gerçek implementasyonda işlem verileriyle test edilecek
      return {
        matchedTransactions: Math.floor(Math.random() * 50) + 1,
        sampleTransactions: [
          { description: 'STARBUCKS COFFEE', amount: -25.50 },
          { description: 'MIGROS MARKET', amount: -150.75 },
          { description: 'MAAŞ ÖDEMESİ', amount: 8500.00 }
        ]
      };
    } catch (error) {
      throw error;
    }
  };

  const handlePreviewImport = async (fileContent, fileType) => {
    try {
      // Mock preview - gerçek implementasyonda dosya içeriği parse edilecek
      return {
        totalTransactions: Math.floor(Math.random() * 100) + 10,
        totalAmount: Math.floor(Math.random() * 10000) + 1000,
        dateRange: '2024-01-01 - 2024-01-31',
        sampleTransactions: [
          { description: 'STARBUCKS COFFEE', amount: -25.50, date: '2024-01-15', category: 'Yemek & İçecek' },
          { description: 'MIGROS MARKET', amount: -150.75, date: '2024-01-14', category: 'Market' },
          { description: 'MAAŞ ÖDEMESİ', amount: 8500.00, date: '2024-01-13', category: 'Gelir' }
        ]
      };
    } catch (error) {
      throw error;
    }
  };

  const handleImportFile = async (fileContent, fileType) => {
    try {
      const result = await bankIntegration.importFromFile(fileContent, fileType);
      
      // Import edilen işlemleri ana uygulamaya ekle
      if (result.transactions && result.transactions.length > 0) {
        for (const transaction of result.transactions) {
          addTransaction({
            type: transaction.amount >= 0 ? 'Gelir' : 'Gider',
            amountTRY: Math.abs(transaction.amount),
            description: transaction.description,
            category: transaction.category,
            date: transaction.date
          });
        }
      }
      
      setImports(bankIntegration.getImports());
      setStats(bankIntegration.getStats());
      return result;
    } catch (error) {
      throw error;
    }
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'connections':
        return (
          <BankConnectionManager
            connections={connections}
            onConnectBank={handleConnectBank}
            onDisconnectBank={handleDisconnectBank}
            onSyncTransactions={handleSyncTransactions}
            onRefreshConnections={handleRefreshConnections}
            themed={themed}
            isDark={isDark}
          />
        );
      case 'sync':
        return (
          <AutoSyncManager
            connections={connections}
            onSyncAll={handleRefreshConnections}
            onSyncConnection={handleSyncTransactions}
            themed={themed}
            isDark={isDark}
          />
        );
      case 'rules':
        return (
          <BankRulesManager
            rules={rules}
            categories={categories}
            onAddRule={handleAddRule}
            onUpdateRule={handleUpdateRule}
            onDeleteRule={handleDeleteRule}
            onTestRule={handleTestRule}
            themed={themed}
            isDark={isDark}
          />
        );
      case 'import':
        return (
          <FileImportManager
            imports={imports}
            categories={categories}
            onImportFile={handleImportFile}
            onPreviewImport={handlePreviewImport}
            themed={themed}
            isDark={isDark}
          />
        );
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: themed.background }}>
        <Text style={{ color: themed.text, fontSize: 16 }}>Yükleniyor...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: themed.background }}>
      {/* Başlık ve İstatistikler */}
      <View style={{ padding: 16, borderBottomWidth: 1, borderBottomColor: themed.border }}>
        <Text style={[styles.sectionTitle, { color: themed.text, fontSize: 24, fontWeight: '700', marginBottom: 8 }]}>
          Banka Bağlantısı
        </Text>
        
        {/* İstatistik Kartları */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
          <View style={[styles.cardRow, { flex: 1, borderColor: themed.border, padding: 12 }]}>
            <Text style={[styles.cardTitle, { color: themed.text, fontSize: 14, fontWeight: '600' }]}>
              Bağlantılar
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
              {stats.activeConnections}/{stats.totalConnections}
            </Text>
          </View>
          <View style={[styles.cardRow, { flex: 1, borderColor: themed.border, padding: 12 }]}>
            <Text style={[styles.cardTitle, { color: themed.text, fontSize: 14, fontWeight: '600' }]}>
              Kurallar
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
              {stats.enabledRules}/{stats.totalRules}
            </Text>
          </View>
          <View style={[styles.cardRow, { flex: 1, borderColor: themed.border, padding: 12 }]}>
            <Text style={[styles.cardTitle, { color: themed.text, fontSize: 14, fontWeight: '600' }]}>
              Import
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
              {stats.totalImports}
            </Text>
          </View>
        </View>

        {/* Tab Navigation */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: -16 }}>
          <View style={{ flexDirection: 'row', gap: 8, paddingRight: 16 }}>
            {tabs.map((tab) => (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  borderRadius: 20,
                  borderWidth: 1,
                  borderColor: activeTab === tab.id ? themed.primary : themed.border,
                  backgroundColor: activeTab === tab.id ? themed.primary : 'transparent',
                  flexDirection: 'row',
                  alignItems: 'center'
                }}
              >
                <Text style={{ marginRight: 6, fontSize: 16 }}>{tab.icon}</Text>
                <Text style={{
                  color: activeTab === tab.id ? '#000' : themed.text,
                  fontSize: 14,
                  fontWeight: '600'
                }}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Tab İçeriği */}
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        <View style={{ padding: 16 }}>
          {renderTabContent()}
        </View>
      </ScrollView>
    </View>
  );
}
