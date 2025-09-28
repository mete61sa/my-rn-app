import React from 'react';
import { View } from 'react-native';
import { styles } from '../../constants/styles';
import { useLanguage } from '../../context/AppContext';
import NavItem from './NavItem';

export default function BottomNav({ active, onChange }) {
  const { t } = useLanguage();
  
  const navItems = [
    { key: 'budgets', label: t('budgets'), icon: '💰' },
    { key: 'transactions', label: t('transactions'), icon: '📝' },
    { key: 'reports', label: t('reports'), icon: '📊' },
    { key: 'more', label: 'Daha Fazla', icon: '⋯' },
  ];

  return (
    <View style={styles.bottomNav}>
      {navItems.map((item) => (
        <NavItem
          key={item.key}
          label={item.label}
          icon={item.icon}
          active={active === item.key}
          onPress={() => onChange(item.key)}
        />
      ))}
    </View>
  );
}
