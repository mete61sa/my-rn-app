import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { defaultBudgets, defaultGoals, defaultCategories, defaultTransactions } from '../constants/data';
import accountManager from '../utils/AccountManager';
import { useLanguage as useLanguageContext } from './LanguageContext';

const AppContext = createContext();

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

export const AppProvider = ({ children }) => {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [budgets, setBudgets] = useState(defaultBudgets);
  const [goals, setGoals] = useState(defaultGoals);
  const [transactions, setTransactions] = useState(defaultTransactions);
  const [categories, setCategories] = useState(defaultCategories);
  const [currency, setCurrency] = useState('TL');
  const [rates, setRates] = useState({ USD: 30, EUR: 33 });
  const [themeMode, setThemeMode] = useState('system');
  const [userEmail, setUserEmail] = useState(null);
  const [userPhone, setUserPhone] = useState(null);
  
  // Çoklu hesap sistemi
  const [accounts, setAccounts] = useState([]);
  const [transfers, setTransfers] = useState([]);

  // Load data from AsyncStorage
  useEffect(() => {
    const loadData = async () => {
      try {
        const savedBudgets = await AsyncStorage.getItem('budgets');
        const savedGoals = await AsyncStorage.getItem('goals');
        const savedTransactions = await AsyncStorage.getItem('transactions');
        const savedCategories = await AsyncStorage.getItem('categories');
        const savedCurrency = await AsyncStorage.getItem('currency');
        const savedRates = await AsyncStorage.getItem('rates');
        const savedThemeMode = await AsyncStorage.getItem('themeMode');
        const savedOnboarding = await AsyncStorage.getItem('onboardingCompleted');
        const savedUserEmail = await AsyncStorage.getItem('userEmail');
        const savedUserPhone = await AsyncStorage.getItem('userPhone');

        if (savedBudgets) setBudgets(JSON.parse(savedBudgets));
        if (savedGoals) setGoals(JSON.parse(savedGoals));
        if (savedTransactions) setTransactions(JSON.parse(savedTransactions));
        if (savedCategories) setCategories(JSON.parse(savedCategories));
        if (savedCurrency) setCurrency(savedCurrency);
        if (savedRates) setRates(JSON.parse(savedRates));
        if (savedThemeMode) setThemeMode(savedThemeMode);
        // Onboarding her zaman kapalı - direkt giriş ekranına yönlendir
        setShowOnboarding(false);
        if (savedUserEmail) setUserEmail(savedUserEmail);
        else setUserEmail('');
        if (savedUserPhone) setUserPhone(savedUserPhone);
        else setUserPhone('');
        
        // Çoklu hesap verilerini yükle
        await accountManager.loadAccounts();
        setAccounts(accountManager.getAccounts());
        setTransfers(accountManager.getTransfers());
      } catch (error) {
        console.error('Data loading error:', error);
      }
    };

    loadData();
  }, []);

  // Save data to AsyncStorage
  const saveData = async () => {
    try {
      await AsyncStorage.setItem('budgets', JSON.stringify(budgets));
      await AsyncStorage.setItem('goals', JSON.stringify(goals));
      await AsyncStorage.setItem('transactions', JSON.stringify(transactions));
      await AsyncStorage.setItem('categories', JSON.stringify(categories));
      await AsyncStorage.setItem('currency', currency);
      await AsyncStorage.setItem('rates', JSON.stringify(rates));
      await AsyncStorage.setItem('themeMode', themeMode);
      if (userEmail) await AsyncStorage.setItem('userEmail', userEmail);
      else await AsyncStorage.removeItem('userEmail');
      if (userPhone) await AsyncStorage.setItem('userPhone', userPhone);
      else await AsyncStorage.removeItem('userPhone');
      
      // Çoklu hesap verilerini kaydet
      await accountManager.saveAccounts();
    } catch (error) {
      console.error('Data saving error:', error);
    }
  };

  // Save data whenever state changes
  useEffect(() => {
    saveData();
  }, [budgets, goals, transactions, categories, currency, rates, themeMode, userEmail, userPhone, accounts, transfers]);

  // Transaction functions
  const addTransaction = (transaction) => {
    const newTransaction = {
      ...transaction,
      id: String(Date.now()),
      date: transaction.date || new Date().toISOString().slice(0, 10),
    };
    setTransactions(prev => [newTransaction, ...prev]);
  };

  // Budget functions
  const addBudget = (budget) => {
    const newBudget = {
      ...budget,
      id: String(Date.now()),
    };
    setBudgets(prev => [...prev, newBudget]);
  };

  const updateBudget = (budgetId, updates) => {
    setBudgets(prev => prev.map(b => b.id === budgetId ? { ...b, ...updates } : b));
  };

  const deleteBudget = (budgetId) => {
    setBudgets(prev => prev.filter(b => b.id !== budgetId));
  };

  // Goal functions
  const addGoal = (goal) => {
    const newGoal = {
      ...goal,
      id: String(Date.now()),
    };
    setGoals(prev => [...prev, newGoal]);
  };

  const updateGoal = (goalId, updates) => {
    setGoals(prev => prev.map(g => g.id === goalId ? { ...g, ...updates } : g));
  };

  const deleteGoal = (goalId) => {
    setGoals(prev => prev.filter(g => g.id !== goalId));
  };

  // Category functions
  const addCategory = (category) => {
    setCategories(prev => [...prev, category]);
  };

  const removeCategory = (categoryId) => {
    setCategories(prev => prev.filter(c => c.id !== categoryId));
  };

  // Settings functions
  const changeCurrency = (newCurrency) => {
    setCurrency(newCurrency);
  };

  const changeThemeMode = (newThemeMode) => {
    setThemeMode(newThemeMode);
  };

  const changeRates = (newRates) => {
    setRates(newRates);
  };

  // Data management functions
  const resetData = async () => {
    try {
      await AsyncStorage.clear();
      setBudgets(defaultBudgets);
      setGoals(defaultGoals);
      setTransactions(defaultTransactions);
      setCategories(defaultCategories);
      setCurrency('TL');
      setRates({ USD: 30, EUR: 33 });
      setThemeMode('system');
      setUserEmail('');
      setUserPhone('');
    } catch (error) {
      console.error('Reset data error:', error);
    }
  };

  const showOnboardingAgain = () => {
    setShowOnboarding(true);
  };

  const completeOnboarding = async () => {
    setShowOnboarding(false);
    await AsyncStorage.setItem('onboardingCompleted', 'true');
  };

  // Oturum yönetimi fonksiyonları
  const signOut = async () => {
    try {
      await AsyncStorage.removeItem('userEmail');
      await AsyncStorage.removeItem('userPhone');
      setUserEmail('');
      setUserPhone('');
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  const isSignedIn = () => {
    return !!(userEmail || userPhone);
  };

  // Çoklu hesap fonksiyonları
  const addAccount = async (accountData) => {
    try {
      const newAccount = await accountManager.addAccount(accountData);
      setAccounts(accountManager.getAccounts());
      return newAccount;
    } catch (error) {
      console.error('Hesap ekleme hatası:', error);
      throw error;
    }
  };

  const updateAccount = async (accountId, updates) => {
    try {
      const updatedAccount = await accountManager.updateAccount(accountId, updates);
      setAccounts(accountManager.getAccounts());
      return updatedAccount;
    } catch (error) {
      console.error('Hesap güncelleme hatası:', error);
      throw error;
    }
  };

  const deleteAccount = async (accountId) => {
    try {
      await accountManager.deleteAccount(accountId);
      setAccounts(accountManager.getAccounts());
      return true;
    } catch (error) {
      console.error('Hesap silme hatası:', error);
      throw error;
    }
  };

  const transferBetweenAccounts = async (fromAccountId, toAccountId, amount, description = '') => {
    try {
      const transfer = await accountManager.transfer(fromAccountId, toAccountId, amount, description);
      setAccounts(accountManager.getAccounts());
      setTransfers(accountManager.getTransfers());
      return transfer;
    } catch (error) {
      console.error('Transfer hatası:', error);
      throw error;
    }
  };

  const getAccountById = (accountId) => {
    return accountManager.getAccountById(accountId);
  };

  const getDefaultAccount = () => {
    return accountManager.getDefaultAccount();
  };

  const getAccountStats = () => {
    return accountManager.getAccountStats();
  };

  const value = {
    // State
    showOnboarding,
    budgets,
    goals,
    transactions,
    categories,
    currency,
    rates,
    themeMode,
    userEmail,
    userPhone,
    accounts,
    transfers,
    
    // Transaction functions
    addTransaction,
    
    // Budget functions
    addBudget,
    updateBudget,
    deleteBudget,
    
    // Goal functions
    addGoal,
    updateGoal,
    deleteGoal,
    
    // Category functions
    addCategory,
    removeCategory,
    
    // Settings functions
    changeCurrency,
    changeThemeMode,
    changeRates,
    setUserEmail,
    setUserPhone,
    
    // Data management functions
    resetData,
    showOnboardingAgain,
    completeOnboarding,
    
    // Oturum yönetimi
    signOut,
    isSignedIn,
    
    // Çoklu hesap fonksiyonları
    addAccount,
    updateAccount,
    deleteAccount,
    transferBetweenAccounts,
    getAccountById,
    getDefaultAccount,
    getAccountStats,
    // Cloud hydrate function
    hydrateApp: (cloud) => {
      try {
        if (cloud?.budgets) setBudgets(cloud.budgets);
        if (cloud?.goals) setGoals(cloud.goals);
        if (cloud?.transactions) setTransactions(cloud.transactions);
        if (cloud?.categories) setCategories(cloud.categories);
        if (cloud?.accounts) {
          setAccounts(cloud.accounts);
          accountManager.accounts = cloud.accounts;
        }
        if (cloud?.transfers) {
          setTransfers(cloud.transfers);
          accountManager.transfers = cloud.transfers;
        }
        if (cloud?.settings) {
          if (cloud.settings.currency) setCurrency(cloud.settings.currency);
          if (cloud.settings.themeMode) setThemeMode(cloud.settings.themeMode);
        }
      } catch (e) {
        console.error('Hydrate error', e);
      }
    },
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};

export const useLanguage = useLanguageContext;
