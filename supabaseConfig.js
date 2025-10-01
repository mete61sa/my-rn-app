// Gerçek Supabase Configuration
import { createClient } from '@supabase/supabase-js';

// Supabase proje bilgileri
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://wptqjyycowpxvofzkvbs.supabase.co';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkYXZxb216Ym9tcGR6d3l5aHNlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkwODA5MDMsImV4cCI6MjA3NDY1NjkwM30.zUnbWyehf3MlhQXsWlR9cFZHdrENuTfo5SvprRXhD4U';

// Supabase client oluştur
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false
  }
});

// Cloud Sync Manager
export class CloudSync {
  static async signUp(email, password) {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });
      
      if (error) {
        console.log('Supabase sign up error:', error.message);
        return { success: false, error: error.message };
      }
      return { success: true, user: data.user };
    } catch (error) {
      console.log('Network error during sign up:', error.message);
      return { success: false, error: 'Ağ bağlantı hatası' };
    }
  }

  static async signIn(email, password) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) {
        console.log('Supabase sign in error:', error.message);
        return { success: false, error: error.message };
      }
      return { success: true, user: data.user };
    } catch (error) {
      console.log('Network error during sign in:', error.message);
      return { success: false, error: 'Ağ bağlantı hatası' };
    }
  }

  static async signOut() {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('Sign out error:', error);
      return { success: false, error: error.message };
    }
  }

  static async getCurrentUser() {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      return { success: true, user };
    } catch (error) {
      console.error('Get user error:', error);
      return { success: false, error: error.message };
    }
  }

  // Veri senkronizasyonu
  static async syncAllData(userId, data) {
    try {
      const { error } = await supabase
        .from('user_data')
        .upsert({
          user_id: userId,
          data: data,
          updated_at: new Date().toISOString()
        });
      
      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('Sync data error:', error);
      return { success: false, error: error.message };
    }
  }

  static async fetchAllData(userId) {
    try {
      const { data, error } = await supabase
        .from('user_data')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (error) throw error;
      return { success: true, data: data?.data || {} };
    } catch (error) {
      console.error('Fetch data error:', error);
      return { success: false, error: error.message };
    }
  }

  // İşlemler
  static async addTransaction(userId, transaction) {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .insert({
          user_id: userId,
          ...transaction,
          created_at: new Date().toISOString()
        })
        .select()
        .single();
      
      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      console.error('Add transaction error:', error);
      return { success: false, error: error.message };
    }
  }

  static async getTransactions(userId) {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return { success: true, data: data || [] };
    } catch (error) {
      console.error('Get transactions error:', error);
      return { success: false, error: error.message };
    }
  }

  // Bütçeler
  static async addBudget(userId, budget) {
    try {
      const { data, error } = await supabase
        .from('budgets')
        .insert({
          user_id: userId,
          ...budget,
          created_at: new Date().toISOString()
        })
        .select()
        .single();
      
      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      console.error('Add budget error:', error);
      return { success: false, error: error.message };
    }
  }

  static async getBudgets(userId) {
    try {
      const { data, error } = await supabase
        .from('budgets')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return { success: true, data: data || [] };
    } catch (error) {
      console.error('Get budgets error:', error);
      return { success: false, error: error.message };
    }
  }

  // Hesaplar
  static async addAccount(userId, account) {
    try {
      const { data, error } = await supabase
        .from('accounts')
        .insert({
          user_id: userId,
          ...account,
          created_at: new Date().toISOString()
        })
        .select()
        .single();
      
      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      console.error('Add account error:', error);
      return { success: false, error: error.message };
    }
  }

  static async getAccounts(userId) {
    try {
      const { data, error } = await supabase
        .from('accounts')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return { success: true, data: data || [] };
    } catch (error) {
      console.error('Get accounts error:', error);
      return { success: false, error: error.message };
    }
  }

  // Kategoriler
  static async addCategory(userId, category) {
    try {
      const { data, error } = await supabase
        .from('categories')
        .insert({
          user_id: userId,
          ...category,
          created_at: new Date().toISOString()
        })
        .select()
        .single();
      
      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      console.error('Add category error:', error);
      return { success: false, error: error.message };
    }
  }

  static async getCategories(userId) {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return { success: true, data: data || [] };
    } catch (error) {
      console.error('Get categories error:', error);
      return { success: false, error: error.message };
    }
  }

  // Hedefler
  static async addGoal(userId, goal) {
    try {
      const { data, error } = await supabase
        .from('goals')
        .insert({
          user_id: userId,
          ...goal,
          created_at: new Date().toISOString()
        })
        .select()
        .single();
      
      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      console.error('Add goal error:', error);
      return { success: false, error: error.message };
    }
  }

  static async getGoals(userId) {
    try {
      const { data, error } = await supabase
        .from('goals')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return { success: true, data: data || [] };
    } catch (error) {
      console.error('Get goals error:', error);
      return { success: false, error: error.message };
    }
  }
}

export default CloudSync;