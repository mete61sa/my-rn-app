import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getTranslations, getAvailableLanguages, getLanguageName } from '../locales';

const LanguageContext = createContext();

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState('tr');
  const [translations, setTranslations] = useState(getTranslations('tr'));

  // Load language from AsyncStorage
  useEffect(() => {
    const loadLanguage = async () => {
      try {
        const savedLanguage = await AsyncStorage.getItem('language');
        if (savedLanguage) {
          setLanguage(savedLanguage);
          setTranslations(getTranslations(savedLanguage));
        }
      } catch (error) {
        console.error('Language loading error:', error);
      }
    };

    loadLanguage();
  }, []);

  // Save language to AsyncStorage
  const saveLanguage = async (newLanguage) => {
    try {
      await AsyncStorage.setItem('language', newLanguage);
    } catch (error) {
      console.error('Language saving error:', error);
    }
  };

  // Change language
  const changeLanguage = async (newLanguage) => {
    setLanguage(newLanguage);
    setTranslations(getTranslations(newLanguage));
    await saveLanguage(newLanguage);
  };

  // Translation function
  const t = (key, params = {}) => {
    let translation = translations[key] || key;
    
    // Replace parameters in translation
    Object.keys(params).forEach(param => {
      translation = translation.replace(`{${param}}`, params[param]);
    });
    
    return translation;
  };

  const value = {
    language,
    translations,
    changeLanguage,
    t,
    getAvailableLanguages: () => getAvailableLanguages(),
    getLanguageName: (code) => getLanguageName(code),
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};
