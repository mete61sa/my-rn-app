// API Service - Tüm backend işlemleri için merkezi servis
import { CloudSync, supabase } from '../../supabaseConfig';

class ApiService {
  constructor() {
    this.baseUrl = process.env.EXPO_PUBLIC_API_URL || 'https://api.budgetapp.com';
    this.isDev = process.env.EXPO_PUBLIC_DEV_MODE === 'true';
    this.mockApis = process.env.EXPO_PUBLIC_MOCK_APIS === 'true';
  }

  // Kimlik doğrulama
  async signUp(email, password) {
    if (this.mockApis) {
      return this.mockSignUp(email, password);
    }
    return await CloudSync.signUp(email, password);
  }

  async signIn(email, password) {
    if (this.mockApis) {
      return this.mockSignIn(email, password);
    }
    return await CloudSync.signIn(email, password);
  }

  async signOut() {
    if (this.mockApis) {
      return this.mockSignOut();
    }
    return await CloudSync.signOut();
  }

  async getCurrentUser() {
    if (this.mockApis) {
      return this.mockGetCurrentUser();
    }
    return await CloudSync.getCurrentUser();
  }

  // İşlemler
  async addTransaction(userId, transaction) {
    if (this.mockApis) {
      return this.mockAddTransaction(transaction);
    }
    return await CloudSync.addTransaction(userId, transaction);
  }

  async getTransactions(userId) {
    if (this.mockApis) {
      return this.mockGetTransactions();
    }
    return await CloudSync.getTransactions(userId);
  }

  async updateTransaction(userId, transactionId, updates) {
    if (this.mockApis) {
      return this.mockUpdateTransaction(transactionId, updates);
    }
    // Supabase'de update işlemi
    try {
      const { data, error } = await supabase
        .from('transactions')
        .update(updates)
        .eq('id', transactionId)
        .eq('user_id', userId)
        .select()
        .single();
      
      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async deleteTransaction(userId, transactionId) {
    if (this.mockApis) {
      return this.mockDeleteTransaction(transactionId);
    }
    // Supabase'de delete işlemi
    try {
      const { error } = await supabase
        .from('transactions')
        .delete()
        .eq('id', transactionId)
        .eq('user_id', userId);
      
      if (error) throw error;
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Bütçeler
  async addBudget(userId, budget) {
    if (this.mockApis) {
      return this.mockAddBudget(budget);
    }
    return await CloudSync.addBudget(userId, budget);
  }

  async getBudgets(userId) {
    if (this.mockApis) {
      return this.mockGetBudgets();
    }
    return await CloudSync.getBudgets(userId);
  }

  // Hesaplar
  async addAccount(userId, account) {
    if (this.mockApis) {
      return this.mockAddAccount(account);
    }
    return await CloudSync.addAccount(userId, account);
  }

  async getAccounts(userId) {
    if (this.mockApis) {
      return this.mockGetAccounts();
    }
    return await CloudSync.getAccounts(userId);
  }

  // Kategoriler
  async addCategory(userId, category) {
    if (this.mockApis) {
      return this.mockAddCategory(category);
    }
    return await CloudSync.addCategory(userId, category);
  }

  async getCategories(userId) {
    if (this.mockApis) {
      return this.mockGetCategories();
    }
    return await CloudSync.getCategories(userId);
  }

  // Hedefler
  async addGoal(userId, goal) {
    if (this.mockApis) {
      return this.mockAddGoal(goal);
    }
    return await CloudSync.addGoal(userId, goal);
  }

  async getGoals(userId) {
    if (this.mockApis) {
      return this.mockGetGoals();
    }
    return await CloudSync.getGoals(userId);
  }

  // Veri senkronizasyonu
  async syncAllData(userId, data) {
    if (this.mockApis) {
      return this.mockSyncAllData(data);
    }
    return await CloudSync.syncAllData(userId, data);
  }

  async fetchAllData(userId) {
    if (this.mockApis) {
      return this.mockFetchAllData();
    }
    return await CloudSync.fetchAllData(userId);
  }

  // Mock fonksiyonlar (geliştirme için)
  mockSignUp(email, password) {
    console.log('Mock sign up:', email);
    return Promise.resolve({
      success: true,
      user: { id: 'mock-user-id', email }
    });
  }

  mockSignIn(email, password) {
    console.log('Mock sign in:', email);
    return Promise.resolve({
      success: true,
      user: { id: 'mock-user-id', email }
    });
  }

  mockSignOut() {
    console.log('Mock sign out');
    return Promise.resolve({ success: true });
  }

  mockGetCurrentUser() {
    return Promise.resolve({
      success: true,
      user: { id: 'mock-user-id', email: 'test@example.com' }
    });
  }

  mockAddTransaction(transaction) {
    console.log('Mock add transaction:', transaction);
    return Promise.resolve({
      success: true,
      data: { id: 'mock-transaction-id', ...transaction }
    });
  }

  mockGetTransactions() {
    return Promise.resolve({
      success: true,
      data: [
        {
          id: '1',
          amount: -150.00,
          description: 'Market alışverişi',
          type: 'expense',
          date: '2024-01-15',
          category: 'Yemek'
        },
        {
          id: '2',
          amount: 5000.00,
          description: 'Maaş',
          type: 'income',
          date: '2024-01-01',
          category: 'Maaş'
        }
      ]
    });
  }

  mockUpdateTransaction(transactionId, updates) {
    console.log('Mock update transaction:', transactionId, updates);
    return Promise.resolve({
      success: true,
      data: { id: transactionId, ...updates }
    });
  }

  mockDeleteTransaction(transactionId) {
    console.log('Mock delete transaction:', transactionId);
    return Promise.resolve({ success: true });
  }

  mockAddBudget(budget) {
    console.log('Mock add budget:', budget);
    return Promise.resolve({
      success: true,
      data: { id: 'mock-budget-id', ...budget }
    });
  }

  mockGetBudgets() {
    return Promise.resolve({
      success: true,
      data: [
        {
          id: '1',
          name: 'Aylık Bütçe',
          limit_amount: 5000.00,
          spent_amount: 3200.00,
          period: 'monthly'
        }
      ]
    });
  }

  mockAddAccount(account) {
    console.log('Mock add account:', account);
    return Promise.resolve({
      success: true,
      data: { id: 'mock-account-id', ...account }
    });
  }

  mockGetAccounts() {
    return Promise.resolve({
      success: true,
      data: [
        {
          id: '1',
          name: 'Ana Hesap',
          type: 'checking',
          balance: 15000.00,
          currency: 'TRY'
        }
      ]
    });
  }

  mockAddCategory(category) {
    console.log('Mock add category:', category);
    return Promise.resolve({
      success: true,
      data: { id: 'mock-category-id', ...category }
    });
  }

  mockGetCategories() {
    return Promise.resolve({
      success: true,
      data: [
        { id: '1', name: 'Yemek', emoji: '🍽️', type: 'expense' },
        { id: '2', name: 'Maaş', emoji: '💰', type: 'income' }
      ]
    });
  }

  mockAddGoal(goal) {
    console.log('Mock add goal:', goal);
    return Promise.resolve({
      success: true,
      data: { id: 'mock-goal-id', ...goal }
    });
  }

  mockGetGoals() {
    return Promise.resolve({
      success: true,
      data: [
        {
          id: '1',
          name: 'Araba Alımı',
          target_amount: 200000.00,
          current_amount: 50000.00,
          target_date: '2024-12-31'
        }
      ]
    });
  }

  mockSyncAllData(data) {
    console.log('Mock sync all data:', data);
    return Promise.resolve({ success: true });
  }

  mockFetchAllData() {
    return Promise.resolve({
      success: true,
      data: {
        transactions: this.mockGetTransactions().data,
        budgets: this.mockGetBudgets().data,
        accounts: this.mockGetAccounts().data,
        categories: this.mockGetCategories().data,
        goals: this.mockGetGoals().data
      }
    });
  }
}

export default new ApiService();
