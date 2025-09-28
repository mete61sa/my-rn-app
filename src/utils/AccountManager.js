// Çoklu Hesap Yönetim Sistemi
// Nakit, banka, kredi kartı ve diğer hesap türlerini yönetir

import AsyncStorage from '@react-native-async-storage/async-storage';

// Hesap türleri
export const ACCOUNT_TYPES = {
  CASH: 'cash',
  BANK: 'bank', 
  CREDIT_CARD: 'credit_card',
  DEBIT_CARD: 'debit_card',
  SAVINGS: 'savings',
  INVESTMENT: 'investment',
  WALLET: 'wallet'
};

// Hesap türü etiketleri
export const ACCOUNT_TYPE_LABELS = {
  [ACCOUNT_TYPES.CASH]: 'Nakit',
  [ACCOUNT_TYPES.BANK]: 'Banka Hesabı',
  [ACCOUNT_TYPES.CREDIT_CARD]: 'Kredi Kartı',
  [ACCOUNT_TYPES.DEBIT_CARD]: 'Banka Kartı',
  [ACCOUNT_TYPES.SAVINGS]: 'Tasarruf Hesabı',
  [ACCOUNT_TYPES.INVESTMENT]: 'Yatırım Hesabı',
  [ACCOUNT_TYPES.WALLET]: 'Dijital Cüzdan'
};

// Hesap türü ikonları
export const ACCOUNT_TYPE_ICONS = {
  [ACCOUNT_TYPES.CASH]: '💵',
  [ACCOUNT_TYPES.BANK]: '🏦',
  [ACCOUNT_TYPES.CREDIT_CARD]: '💳',
  [ACCOUNT_TYPES.DEBIT_CARD]: '💳',
  [ACCOUNT_TYPES.SAVINGS]: '💰',
  [ACCOUNT_TYPES.INVESTMENT]: '📈',
  [ACCOUNT_TYPES.WALLET]: '📱'
};

// Varsayılan hesaplar
export const DEFAULT_ACCOUNTS = [
  {
    id: 'cash_main',
    name: 'Nakit',
    type: ACCOUNT_TYPES.CASH,
    balance: 0,
    currency: 'TRY',
    color: '#4CAF50',
    isDefault: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'bank_main',
    name: 'Ana Banka Hesabı',
    type: ACCOUNT_TYPES.BANK,
    balance: 0,
    currency: 'TRY',
    color: '#2196F3',
    isDefault: false,
    createdAt: new Date().toISOString()
  },
  {
    id: 'credit_main',
    name: 'Kredi Kartı',
    type: ACCOUNT_TYPES.CREDIT_CARD,
    balance: 0,
    currency: 'TRY',
    color: '#FF9800',
    isDefault: false,
    creditLimit: 10000,
    createdAt: new Date().toISOString()
  }
];

class AccountManager {
  constructor() {
    this.accounts = [];
    this.transfers = [];
    this.loadAccounts();
  }

  // Hesapları AsyncStorage'dan yükle
  async loadAccounts() {
    try {
      const storedAccounts = await AsyncStorage.getItem('accounts');
      const storedTransfers = await AsyncStorage.getItem('account_transfers');
      
      if (storedAccounts) {
        this.accounts = JSON.parse(storedAccounts);
      } else {
        this.accounts = [...DEFAULT_ACCOUNTS];
        await this.saveAccounts();
      }

      if (storedTransfers) {
        this.transfers = JSON.parse(storedTransfers);
      }
    } catch (error) {
      console.error('Hesaplar yüklenirken hata:', error);
      this.accounts = [...DEFAULT_ACCOUNTS];
    }
  }

  // Hesapları AsyncStorage'a kaydet
  async saveAccounts() {
    try {
      await AsyncStorage.setItem('accounts', JSON.stringify(this.accounts));
      await AsyncStorage.setItem('account_transfers', JSON.stringify(this.transfers));
    } catch (error) {
      console.error('Hesaplar kaydedilirken hata:', error);
    }
  }

  // Tüm hesapları getir
  getAccounts() {
    return this.accounts;
  }

  // ID'ye göre hesap getir
  getAccountById(id) {
    return this.accounts.find(account => account.id === id);
  }

  // Varsayılan hesabı getir
  getDefaultAccount() {
    return this.accounts.find(account => account.isDefault) || this.accounts[0];
  }

  // Hesap türüne göre hesapları getir
  getAccountsByType(type) {
    return this.accounts.filter(account => account.type === type);
  }

  // Yeni hesap ekle
  async addAccount(accountData) {
    const newAccount = {
      id: `account_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: accountData.name,
      type: accountData.type || ACCOUNT_TYPES.CASH,
      balance: accountData.balance || 0,
      currency: accountData.currency || 'TRY',
      color: accountData.color || '#2196F3',
      isDefault: accountData.isDefault || false,
      creditLimit: accountData.creditLimit,
      createdAt: new Date().toISOString(),
      ...accountData
    };

    // Eğer varsayılan hesap olarak işaretleniyorsa, diğerlerini false yap
    if (newAccount.isDefault) {
      this.accounts.forEach(account => {
        account.isDefault = false;
      });
    }

    this.accounts.push(newAccount);
    await this.saveAccounts();
    return newAccount;
  }

  // Hesap güncelle
  async updateAccount(id, updates) {
    const accountIndex = this.accounts.findIndex(account => account.id === id);
    if (accountIndex === -1) {
      throw new Error('Hesap bulunamadı');
    }

    // Eğer varsayılan hesap olarak işaretleniyorsa, diğerlerini false yap
    if (updates.isDefault) {
      this.accounts.forEach(account => {
        account.isDefault = false;
      });
    }

    this.accounts[accountIndex] = {
      ...this.accounts[accountIndex],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    await this.saveAccounts();
    return this.accounts[accountIndex];
  }

  // Hesap sil
  async deleteAccount(id) {
    const accountIndex = this.accounts.findIndex(account => account.id === id);
    if (accountIndex === -1) {
      throw new Error('Hesap bulunamadı');
    }

    const account = this.accounts[accountIndex];
    
    // Varsayılan hesap silinemez
    if (account.isDefault) {
      throw new Error('Varsayılan hesap silinemez');
    }

    // Hesapta bakiye varsa silinemez
    if (account.balance !== 0) {
      throw new Error('Bakiyesi olan hesap silinemez');
    }

    this.accounts.splice(accountIndex, 1);
    await this.saveAccounts();
    return true;
  }

  // Hesap bakiyesini güncelle
  async updateBalance(id, newBalance) {
    return await this.updateAccount(id, { balance: newBalance });
  }

  // Hesap bakiyesini artır/azalt
  async adjustBalance(id, amount) {
    const account = this.getAccountById(id);
    if (!account) {
      throw new Error('Hesap bulunamadı');
    }

    const newBalance = account.balance + amount;
    return await this.updateBalance(id, newBalance);
  }

  // Hesap transferi
  async transfer(fromAccountId, toAccountId, amount, description = '') {
    const fromAccount = this.getAccountById(fromAccountId);
    const toAccount = this.getAccountById(toAccountId);

    if (!fromAccount || !toAccount) {
      throw new Error('Hesap bulunamadı');
    }

    if (fromAccountId === toAccountId) {
      throw new Error('Aynı hesaba transfer yapılamaz');
    }

    if (amount <= 0) {
      throw new Error('Transfer tutarı pozitif olmalıdır');
    }

    // Kredi kartı için limit kontrolü
    if (fromAccount.type === ACCOUNT_TYPES.CREDIT_CARD) {
      const newBalance = fromAccount.balance + amount;
      if (fromAccount.creditLimit && newBalance > fromAccount.creditLimit) {
        throw new Error('Kredi kartı limiti aşıldı');
      }
    } else {
      // Normal hesap için bakiye kontrolü
      if (fromAccount.balance < amount) {
        throw new Error('Yetersiz bakiye');
      }
    }

    // Transfer işlemini gerçekleştir
    await this.adjustBalance(fromAccountId, -amount);
    await this.adjustBalance(toAccountId, amount);

    // Transfer kaydını oluştur
    const transfer = {
      id: `transfer_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      fromAccountId,
      toAccountId,
      amount,
      description,
      date: new Date().toISOString(),
      createdAt: new Date().toISOString()
    };

    this.transfers.push(transfer);
    await this.saveAccounts();

    return transfer;
  }

  // Transfer geçmişini getir
  getTransfers(accountId = null) {
    if (accountId) {
      return this.transfers.filter(transfer => 
        transfer.fromAccountId === accountId || transfer.toAccountId === accountId
      );
    }
    return this.transfers;
  }

  // Toplam net varlık hesapla
  getTotalNetWorth() {
    return this.accounts.reduce((total, account) => {
      if (account.type === ACCOUNT_TYPES.CREDIT_CARD) {
        // Kredi kartı borcu olarak sayılır
        return total - account.balance;
      }
      return total + account.balance;
    }, 0);
  }

  // Hesap türüne göre toplam bakiye
  getTotalByType(type) {
    return this.accounts
      .filter(account => account.type === type)
      .reduce((total, account) => total + account.balance, 0);
  }

  // Para birimine göre toplam bakiye
  getTotalByCurrency(currency) {
    return this.accounts
      .filter(account => account.currency === currency)
      .reduce((total, account) => {
        if (account.type === ACCOUNT_TYPES.CREDIT_CARD) {
          return total - account.balance;
        }
        return total + account.balance;
      }, 0);
  }

  // Hesap istatistikleri
  getAccountStats() {
    const stats = {
      totalAccounts: this.accounts.length,
      totalNetWorth: this.getTotalNetWorth(),
      accountsByType: {},
      totalByCurrency: {},
      creditCardDebt: 0,
      availableCredit: 0
    };

    // Hesap türüne göre sayım
    Object.values(ACCOUNT_TYPES).forEach(type => {
      stats.accountsByType[type] = this.accounts.filter(acc => acc.type === type).length;
    });

    // Para birimine göre toplam
    const currencies = [...new Set(this.accounts.map(acc => acc.currency))];
    currencies.forEach(currency => {
      stats.totalByCurrency[currency] = this.getTotalByCurrency(currency);
    });

    // Kredi kartı borcu ve kullanılabilir limit
    this.accounts
      .filter(acc => acc.type === ACCOUNT_TYPES.CREDIT_CARD)
      .forEach(acc => {
        stats.creditCardDebt += acc.balance;
        if (acc.creditLimit) {
          stats.availableCredit += acc.creditLimit - acc.balance;
        }
      });

    return stats;
  }

  // Hesap rengi oluştur
  generateAccountColor(type) {
    const colors = {
      [ACCOUNT_TYPES.CASH]: '#4CAF50',
      [ACCOUNT_TYPES.BANK]: '#2196F3',
      [ACCOUNT_TYPES.CREDIT_CARD]: '#FF9800',
      [ACCOUNT_TYPES.DEBIT_CARD]: '#9C27B0',
      [ACCOUNT_TYPES.SAVINGS]: '#00BCD4',
      [ACCOUNT_TYPES.INVESTMENT]: '#795548',
      [ACCOUNT_TYPES.WALLET]: '#E91E63'
    };
    return colors[type] || '#607D8B';
  }

  // Hesap adı önerisi oluştur
  generateAccountName(type, existingNames = []) {
    const baseNames = {
      [ACCOUNT_TYPES.CASH]: 'Nakit',
      [ACCOUNT_TYPES.BANK]: 'Banka Hesabı',
      [ACCOUNT_TYPES.CREDIT_CARD]: 'Kredi Kartı',
      [ACCOUNT_TYPES.DEBIT_CARD]: 'Banka Kartı',
      [ACCOUNT_TYPES.SAVINGS]: 'Tasarruf Hesabı',
      [ACCOUNT_TYPES.INVESTMENT]: 'Yatırım Hesabı',
      [ACCOUNT_TYPES.WALLET]: 'Dijital Cüzdan'
    };

    let baseName = baseNames[type] || 'Hesap';
    let counter = 1;
    let suggestedName = baseName;

    while (existingNames.includes(suggestedName)) {
      suggestedName = `${baseName} ${counter}`;
      counter++;
    }

    return suggestedName;
  }
}

// Singleton instance
const accountManager = new AccountManager();

export default accountManager;
