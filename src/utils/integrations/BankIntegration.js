// Banka Bağlantı Sistemi
// Open Banking API, otomatik senkronizasyon ve işlem kategorileme

import AsyncStorage from '@react-native-async-storage/async-storage';
import { guessCategory } from './ai';
import { encode, decode } from 'react-native-quick-base64';

// Desteklenen bankalar
export const SUPPORTED_BANKS = {
  AKBANK: {
    id: 'akbank',
    name: 'Akbank',
    logo: '🏦',
    color: '#E31E24',
    apiEndpoint: 'https://api.akbank.com',
    supportedFeatures: ['transactions', 'balance', 'accounts']
  },
  GARANTI: {
    id: 'garanti',
    name: 'Garanti BBVA',
    logo: '🏦',
    color: '#00A651',
    apiEndpoint: 'https://api.garanti.com.tr',
    supportedFeatures: ['transactions', 'balance', 'accounts']
  },
  ISBANK: {
    id: 'isbank',
    name: 'İş Bankası',
    logo: '🏦',
    color: '#1E3A8A',
    apiEndpoint: 'https://api.isbank.com.tr',
    supportedFeatures: ['transactions', 'balance', 'accounts']
  },
  YAPIKREDI: {
    id: 'yapikredi',
    name: 'Yapı Kredi',
    logo: '🏦',
    color: '#FF6B35',
    apiEndpoint: 'https://api.yapikredi.com.tr',
    supportedFeatures: ['transactions', 'balance', 'accounts']
  },
  ZIRAAT: {
    id: 'ziraat',
    name: 'Ziraat Bankası',
    logo: '🏦',
    color: '#2E7D32',
    apiEndpoint: 'https://api.ziraatbank.com.tr',
    supportedFeatures: ['transactions', 'balance', 'accounts']
  }
};

// Banka bağlantı durumları
export const CONNECTION_STATUS = {
  DISCONNECTED: 'disconnected',
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  ERROR: 'error',
  EXPIRED: 'expired'
};

// Banka kural türleri
export const RULE_TYPES = {
  CATEGORY: 'category',
  DESCRIPTION: 'description',
  AMOUNT: 'amount',
  MERCHANT: 'merchant'
};

class BankIntegration {
  constructor() {
    this.connections = [];
    this.rules = [];
    this.imports = [];
    this.loadData();
  }

  // Verileri AsyncStorage'dan yükle
  async loadData() {
    try {
      const storedConnections = await AsyncStorage.getItem('bank_connections');
      const storedRules = await AsyncStorage.getItem('bank_rules');
      const storedImports = await AsyncStorage.getItem('bank_imports');

      if (storedConnections) {
        this.connections = JSON.parse(storedConnections);
      }

      if (storedRules) {
        this.rules = JSON.parse(storedRules);
      }

      if (storedImports) {
        this.imports = JSON.parse(storedImports);
      }
    } catch (error) {
      console.error('Banka verileri yüklenirken hata:', error);
    }
  }

  // Verileri AsyncStorage'a kaydet
  async saveData() {
    try {
      await AsyncStorage.setItem('bank_connections', JSON.stringify(this.connections));
      await AsyncStorage.setItem('bank_rules', JSON.stringify(this.rules));
      await AsyncStorage.setItem('bank_imports', JSON.stringify(this.imports));
    } catch (error) {
      console.error('Banka verileri kaydedilirken hata:', error);
    }
  }

  // Banka bağlantısı oluştur
  async connectBank(bankId, credentials) {
    const bank = SUPPORTED_BANKS[bankId.toUpperCase()];
    if (!bank) {
      throw new Error('Desteklenmeyen banka');
    }

    const connection = {
      id: `conn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      bankId,
      bankName: bank.name,
      status: CONNECTION_STATUS.CONNECTING,
      credentials: this.encryptCredentials(credentials),
      connectedAt: new Date().toISOString(),
      lastSync: null,
      accounts: [],
      error: null
    };

    try {
      // Mock API çağrısı - gerçek implementasyonda Open Banking API kullanılacak
      const mockResponse = await this.mockBankConnection(bankId, credentials);
      
      connection.status = CONNECTION_STATUS.CONNECTED;
      connection.accounts = mockResponse.accounts;
      connection.lastSync = new Date().toISOString();

      this.connections.push(connection);
      await this.saveData();

      return connection;
    } catch (error) {
      connection.status = CONNECTION_STATUS.ERROR;
      connection.error = error.message;
      this.connections.push(connection);
      await this.saveData();
      throw error;
    }
  }

  // Mock banka bağlantısı (geliştirme için)
  async mockBankConnection(bankId, credentials) {
    // Gerçek implementasyonda Open Banking API kullanılacak
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (credentials.username && credentials.password) {
          resolve({
            accounts: [
              {
                id: 'acc_1',
                name: 'Ana Hesap',
                type: 'checking',
                balance: 15000,
                currency: 'TRY',
                accountNumber: '****1234'
              },
              {
                id: 'acc_2',
                name: 'Tasarruf Hesabı',
                type: 'savings',
                balance: 50000,
                currency: 'TRY',
                accountNumber: '****5678'
              }
            ]
          });
        } else {
          reject(new Error('Geçersiz kimlik bilgileri'));
        }
      }, 2000);
    });
  }

  // Banka bağlantısını kes
  async disconnectBank(connectionId) {
    const connectionIndex = this.connections.findIndex(c => c.id === connectionId);
    if (connectionIndex === -1) {
      throw new Error('Banka bağlantısı bulunamadı');
    }

    this.connections.splice(connectionIndex, 1);
    await this.saveData();
    return true;
  }

  // İşlemleri senkronize et
  async syncTransactions(connectionId, options = {}) {
    const connection = this.connections.find(c => c.id === connectionId);
    if (!connection) {
      throw new Error('Banka bağlantısı bulunamadı');
    }

    if (connection.status !== CONNECTION_STATUS.CONNECTED) {
      throw new Error('Banka bağlantısı aktif değil');
    }

    try {
      // Mock işlem verileri
      const mockTransactions = await this.mockFetchTransactions(connection.bankId, options);
      
      // İşlemleri kategorile
      const categorizedTransactions = mockTransactions.map(tx => ({
        ...tx,
        category: this.categorizeTransaction(tx),
        accountId: connection.accounts[0]?.id // İlk hesaba ata
      }));

      // Import kaydı oluştur
      const importRecord = {
        id: `import_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        connectionId,
        date: new Date().toISOString(),
        status: 'completed',
        transactions: categorizedTransactions,
        count: categorizedTransactions.length
      };

      this.imports.push(importRecord);
      connection.lastSync = new Date().toISOString();
      await this.saveData();

      return importRecord;
    } catch (error) {
      console.error('İşlem senkronizasyonu hatası:', error);
      throw error;
    }
  }

  // Mock işlem verileri
  async mockFetchTransactions(bankId, options) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const transactions = [
          {
            id: 'tx_1',
            date: '2024-01-15',
            description: 'STARBUCKS COFFEE',
            amount: -25.50,
            currency: 'TRY',
            type: 'debit',
            merchant: 'Starbucks',
            reference: 'POS123456'
          },
          {
            id: 'tx_2',
            date: '2024-01-14',
            description: 'MIGROS MARKET',
            amount: -150.75,
            currency: 'TRY',
            type: 'debit',
            merchant: 'Migros',
            reference: 'POS789012'
          },
          {
            id: 'tx_3',
            date: '2024-01-13',
            description: 'MAAŞ ÖDEMESİ',
            amount: 8500.00,
            currency: 'TRY',
            type: 'credit',
            merchant: 'İşveren',
            reference: 'SALARY001'
          }
        ];
        resolve(transactions);
      }, 1500);
    });
  }

  // İşlemi kategorile
  categorizeTransaction(transaction) {
    // Önce kuralları kontrol et
    for (const rule of this.rules) {
      if (rule.enabled && this.matchesRule(transaction, rule)) {
        return rule.category;
      }
    }

    // AI ile kategori tahmin et
    return guessCategory(transaction.description);
  }

  // Kural eşleşmesi kontrol et
  matchesRule(transaction, rule) {
    switch (rule.type) {
      case RULE_TYPES.DESCRIPTION:
        return transaction.description.toLowerCase().includes(rule.value.toLowerCase());
      case RULE_TYPES.MERCHANT:
        return transaction.merchant?.toLowerCase().includes(rule.value.toLowerCase());
      case RULE_TYPES.AMOUNT:
        const amount = Math.abs(transaction.amount);
        switch (rule.operator) {
          case 'equals':
            return amount === parseFloat(rule.value);
          case 'greater':
            return amount > parseFloat(rule.value);
          case 'less':
            return amount < parseFloat(rule.value);
          default:
            return false;
        }
      default:
        return false;
    }
  }

  // Kural ekle
  async addRule(rule) {
    const newRule = {
      id: `rule_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: rule.name,
      type: rule.type,
      value: rule.value,
      operator: rule.operator,
      category: rule.category,
      enabled: true,
      createdAt: new Date().toISOString()
    };

    this.rules.push(newRule);
    await this.saveData();
    return newRule;
  }

  // Kural güncelle
  async updateRule(ruleId, updates) {
    const ruleIndex = this.rules.findIndex(r => r.id === ruleId);
    if (ruleIndex === -1) {
      throw new Error('Kural bulunamadı');
    }

    this.rules[ruleIndex] = {
      ...this.rules[ruleIndex],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    await this.saveData();
    return this.rules[ruleIndex];
  }

  // Kural sil
  async deleteRule(ruleId) {
    const ruleIndex = this.rules.findIndex(r => r.id === ruleId);
    if (ruleIndex === -1) {
      throw new Error('Kural bulunamadı');
    }

    this.rules.splice(ruleIndex, 1);
    await this.saveData();
    return true;
  }

  // CSV/OFX import
  async importFromFile(fileData, fileType) {
    try {
      let transactions = [];

      if (fileType === 'csv') {
        transactions = this.parseCSV(fileData);
      } else if (fileType === 'ofx') {
        transactions = this.parseOFX(fileData);
      } else {
        throw new Error('Desteklenmeyen dosya türü');
      }

      // İşlemleri kategorile
      const categorizedTransactions = transactions.map(tx => ({
        ...tx,
        category: this.categorizeTransaction(tx)
      }));

      // Import kaydı oluştur
      const importRecord = {
        id: `import_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'file',
        fileType,
        date: new Date().toISOString(),
        status: 'completed',
        transactions: categorizedTransactions,
        count: categorizedTransactions.length
      };

      this.imports.push(importRecord);
      await this.saveData();

      return importRecord;
    } catch (error) {
      console.error('Dosya import hatası:', error);
      throw error;
    }
  }

  // CSV parse
  parseCSV(csvData) {
    const lines = csvData.split('\n');
    const headers = lines[0].split(',').map(h => h.trim());
    const transactions = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      if (values.length === headers.length) {
        const transaction = {};
        headers.forEach((header, index) => {
          transaction[header.toLowerCase()] = values[index];
        });
        transactions.push(transaction);
      }
    }

    return transactions;
  }

  // OFX parse (basit implementasyon)
  parseOFX(ofxData) {
    // Basit OFX parser - gerçek implementasyonda daha kapsamlı olmalı
    const transactions = [];
    const lines = ofxData.split('\n');
    
    let currentTransaction = {};
    for (const line of lines) {
      if (line.includes('<STMTTRN>')) {
        currentTransaction = {};
      } else if (line.includes('<DTPOSTED>')) {
        currentTransaction.date = line.replace(/<[^>]*>/g, '');
      } else if (line.includes('<TRNAMT>')) {
        currentTransaction.amount = parseFloat(line.replace(/<[^>]*>/g, ''));
      } else if (line.includes('<NAME>')) {
        currentTransaction.description = line.replace(/<[^>]*>/g, '');
      } else if (line.includes('</STMTTRN>')) {
        if (currentTransaction.date && currentTransaction.amount && currentTransaction.description) {
          transactions.push(currentTransaction);
        }
      }
    }

    return transactions;
  }

  // Kimlik bilgilerini şifrele
  encryptCredentials(credentials) {
    // Basit şifreleme - gerçek implementasyonda güçlü şifreleme kullanılmalı
    return {
      username: encode(credentials.username),
      password: encode(credentials.password)
    };
  }

  // Kimlik bilgilerini çöz
  decryptCredentials(encryptedCredentials) {
    return {
      username: decode(encryptedCredentials.username),
      password: decode(encryptedCredentials.password)
    };
  }

  // Bağlantı durumunu kontrol et
  async checkConnectionStatus(connectionId) {
    const connection = this.connections.find(c => c.id === connectionId);
    if (!connection) {
      return CONNECTION_STATUS.DISCONNECTED;
    }

    // Mock durum kontrolü
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(connection.status);
      }, 1000);
    });
  }

  // Tüm bağlantıları yenile
  async refreshAllConnections() {
    const results = [];
    
    for (const connection of this.connections) {
      if (connection.status === CONNECTION_STATUS.CONNECTED) {
        try {
          const result = await this.syncTransactions(connection.id);
          results.push({ connectionId: connection.id, success: true, result });
        } catch (error) {
          results.push({ connectionId: connection.id, success: false, error: error.message });
        }
      }
    }

    return results;
  }

  // İstatistikler
  getStats() {
    return {
      totalConnections: this.connections.length,
      activeConnections: this.connections.filter(c => c.status === CONNECTION_STATUS.CONNECTED).length,
      totalRules: this.rules.length,
      enabledRules: this.rules.filter(r => r.enabled).length,
      totalImports: this.imports.length,
      lastImport: this.imports.length > 0 ? this.imports[this.imports.length - 1].date : null
    };
  }

  // Bağlantıları getir
  getConnections() {
    return this.connections;
  }

  // Kuralları getir
  getRules() {
    return this.rules;
  }

  // Import geçmişini getir
  getImports() {
    return this.imports;
  }

  // Bağlantıyı getir
  getConnection(connectionId) {
    return this.connections.find(c => c.id === connectionId);
  }
}

// Singleton instance
const bankIntegration = new BankIntegration();

export default bankIntegration;
