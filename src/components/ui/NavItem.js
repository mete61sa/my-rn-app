import React from 'react';
import { TouchableOpacity, Text } from 'react-native';
import { styles } from '../../constants/styles';

export default function NavItem({ label, icon, active = false, onPress }) {
  return (
    <TouchableOpacity 
      style={[styles.navItem, active && styles.navItemActive]} 
      onPress={onPress}
    >
      <Text style={{ fontSize: 20 }}>{icon}</Text>
      <Text style={[styles.navItemText, active && styles.navItemTextActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}
