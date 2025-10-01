// Bank API Service - Gerçek banka entegrasyonları
import { supabase } from '../../supabaseConfig';

class BankApiService {
  constructor() {
    this.isDev = process.env.EXPO_PUBLIC_DEV_MODE === 'true';
    this.mockApis = process.env.EXPO_PUBLIC_MOCK_APIS === 'true';
    this.apiKey = process.env.EXPO_PUBLIC_BANK_API_KEY;
    this.apiSecret = process.env.EXPO_PUBLIC_BANK_SECRET;
  }

  // Desteklenen bankalar
  getSupportedBanks() {
    return [
      {
        id: 'akbank',
        name: 'Akbank',
        logo: '🏦',
        apiEndpoint: 'https://api.akbank.com',
        features: ['transactions', 'balance', 'transfers']
      },
      {
        id: 'garanti',
        name: 'Garanti BBVA',
        logo: '🏦',
        apiEndpoint: 'https://api.garanti.com',
        features: ['transactions', 'balance', 'transfers']
      },
      {
        id: 'isbank',
        name: 'İş Bankası',
        logo: '🏦',
        apiEndpoint: 'https://api.isbank.com',
        features: ['transactions', 'balance', 'transfers']
      },
      {
        id: 'yapikredi',
        name: 'Yapı Kredi',
        logo: '🏦',
        apiEndpoint: 'https://api.yapikredi.com',
        features: ['transactions', 'balance', 'transfers']
      },
      {
        id: 'ziraat',
        name: 'Ziraat Bankası',
        logo: '🏦',
        apiEndpoint: 'https://api.ziraat.com',
        features: ['transactions', 'balance', 'transfers']
      }
    ];
  }

  // Banka bağlantısı kurma
  async connectBank(userId, bankId, credentials) {
    if (this.mockApis) {
      return this.mockConnectBank(bankId, credentials);
    }

    try {
      // Gerçek banka API'sine bağlantı
      const bank = this.getSupportedBanks().find(b => b.id === bankId);
      if (!bank) {
        throw new Error('Desteklenmeyen banka');
      }

      // API çağrısı
      const response = await fetch(`${bank.apiEndpoint}/auth`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
          'X-API-Secret': this.apiSecret
        },
        body: JSON.stringify({
          username: credentials.username,
          password: credentials.password,
          client_id: credentials.clientId
        })
      });

      if (!response.ok) {
        throw new Error('Banka bağlantısı başarısız');
      }

      const data = await response.json();
      
      // Bağlantı bilgilerini veritabanına kaydet
      const { data: connection, error } = await supabase
        .from('bank_connections')
        .insert({
          user_id: userId,
          bank_name: bank.name,
          bank_code: bankId,
          connection_status: 'connected',
          credentials_encrypted: this.encryptCredentials(credentials),
          last_sync: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: connection,
        accounts: data.accounts
      };

    } catch (error) {
      console.error('Bank connection error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Banka bağlantısını kesme
  async disconnectBank(userId, connectionId) {
    if (this.mockApis) {
      return this.mockDisconnectBank(connectionId);
    }

    try {
      const { error } = await supabase
        .from('bank_connections')
        .update({ connection_status: 'disconnected' })
        .eq('id', connectionId)
        .eq('user_id', userId);

      if (error) throw error;

      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // İşlemleri senkronize etme
  async syncTransactions(userId, connectionId) {
    if (this.mockApis) {
      return this.mockSyncTransactions();
    }

    try {
      // Bağlantı bilgilerini al
      const { data: connection, error: connError } = await supabase
        .from('bank_connections')
        .select('*')
        .eq('id', connectionId)
        .eq('user_id', userId)
        .single();

      if (connError) throw connError;

      // Banka API'sinden işlemleri çek
      const bank = this.getSupportedBanks().find(b => b.id === connection.bank_code);
      const credentials = this.decryptCredentials(connection.credentials_encrypted);

      const response = await fetch(`${bank.apiEndpoint}/transactions`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'X-API-Secret': this.apiSecret,
          'X-Client-ID': credentials.clientId
        }
      });

      if (!response.ok) {
        throw new Error('İşlemler çekilemedi');
      }

      const transactions = await response.json();

      // İşlemleri veritabanına kaydet
      const { data: savedTransactions, error: saveError } = await supabase
        .from('transactions')
        .insert(
          transactions.map(tx => ({
            user_id: userId,
            account_id: connection.account_id,
            amount: tx.amount,
            description: tx.description,
            type: tx.type,
            date: tx.date,
            bank_transaction_id: tx.id
          }))
        )
        .select();

      if (saveError) throw saveError;

      // Son senkronizasyon zamanını güncelle
      await supabase
        .from('bank_connections')
        .update({ last_sync: new Date().toISOString() })
        .eq('id', connectionId);

      return {
        success: true,
        data: savedTransactions,
        count: savedTransactions.length
      };

    } catch (error) {
      console.error('Sync transactions error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Hesap bakiyesini güncelleme
  async updateBalance(userId, connectionId) {
    if (this.mockApis) {
      return this.mockUpdateBalance();
    }

    try {
      const { data: connection, error: connError } = await supabase
        .from('bank_connections')
        .select('*')
        .eq('id', connectionId)
        .eq('user_id', userId)
        .single();

      if (connError) throw connError;

      const bank = this.getSupportedBanks().find(b => b.id === connection.bank_code);
      const credentials = this.decryptCredentials(connection.credentials_encrypted);

      const response = await fetch(`${bank.apiEndpoint}/balance`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'X-API-Secret': this.apiSecret,
          'X-Client-ID': credentials.clientId
        }
      });

      if (!response.ok) {
        throw new Error('Bakiye güncellenemedi');
      }

      const balanceData = await response.json();

      // Hesap bakiyesini güncelle
      const { error: updateError } = await supabase
        .from('accounts')
        .update({ balance: balanceData.balance })
        .eq('id', connection.account_id);

      if (updateError) throw updateError;

      return {
        success: true,
        data: { balance: balanceData.balance }
      };

    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Dosya import (CSV, OFX)
  async importTransactions(userId, fileData, fileType) {
    if (this.mockApis) {
      return this.mockImportTransactions(fileType);
    }

    try {
      let transactions = [];

      if (fileType === 'csv') {
        transactions = this.parseCSV(fileData);
      } else if (fileType === 'ofx') {
        transactions = this.parseOFX(fileData);
      } else {
        throw new Error('Desteklenmeyen dosya formatı');
      }

      // İşlemleri veritabanına kaydet
      const { data: savedTransactions, error } = await supabase
        .from('transactions')
        .insert(
          transactions.map(tx => ({
            user_id: userId,
            amount: tx.amount,
            description: tx.description,
            type: tx.type,
            date: tx.date,
            import_source: fileType
          }))
        )
        .select();

      if (error) throw error;

      return {
        success: true,
        data: savedTransactions,
        count: savedTransactions.length
      };

    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Mock fonksiyonlar
  mockConnectBank(bankId, credentials) {
    console.log('Mock bank connection:', bankId);
    return Promise.resolve({
      success: true,
      data: {
        id: 'mock-connection-id',
        bank_name: bankId,
        connection_status: 'connected'
      },
      accounts: [
        {
          id: 'mock-account-1',
          name: 'Ana Hesap',
          balance: 15000.00,
          currency: 'TRY'
        }
      ]
    });
  }

  mockDisconnectBank(connectionId) {
    console.log('Mock disconnect bank:', connectionId);
    return Promise.resolve({ success: true });
  }

  mockSyncTransactions() {
    console.log('Mock sync transactions');
    return Promise.resolve({
      success: true,
      data: [
        {
          id: 'mock-tx-1',
          amount: -250.00,
          description: 'Market alışverişi',
          type: 'expense',
          date: '2024-01-15'
        },
        {
          id: 'mock-tx-2',
          amount: -120.00,
          description: 'Benzin',
          type: 'expense',
          date: '2024-01-14'
        }
      ],
      count: 2
    });
  }

  mockUpdateBalance() {
    console.log('Mock update balance');
    return Promise.resolve({
      success: true,
      data: { balance: 14750.00 }
    });
  }

  mockImportTransactions(fileType) {
    console.log('Mock import transactions:', fileType);
    return Promise.resolve({
      success: true,
      data: [
        {
          id: 'mock-import-1',
          amount: -100.00,
          description: 'İmport edilen işlem',
          type: 'expense',
          date: '2024-01-10'
        }
      ],
      count: 1
    });
  }

  // Yardımcı fonksiyonlar
  encryptCredentials(credentials) {
    // Gerçek uygulamada şifreleme kullanın
    return JSON.stringify(credentials);
  }

  decryptCredentials(encryptedCredentials) {
    // Gerçek uygulamada şifre çözme kullanın
    return JSON.parse(encryptedCredentials);
  }

  parseCSV(csvData) {
    // CSV parsing logic
    const lines = csvData.split('\n');
    const transactions = [];
    
    for (let i = 1; i < lines.length; i++) {
      const [date, description, amount, type] = lines[i].split(',');
      if (date && description && amount) {
        transactions.push({
          date,
          description,
          amount: parseFloat(amount),
          type: type || 'expense'
        });
      }
    }
    
    return transactions;
  }

  parseOFX(ofxData) {
    // OFX parsing logic
    // Bu basit bir örnek, gerçek OFX parser kullanın
    return [
      {
        date: '2024-01-15',
        description: 'OFX Import',
        amount: -200.00,
        type: 'expense'
      }
    ];
  }
}

export default new BankApiService();
