import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { styles } from '../constants/styles';

export default function Header({ title, onBackPress }) {
  return (
    <View style={styles.header}>
      {onBackPress && (
        <TouchableOpacity onPress={onBackPress} style={styles.backBtn}>
          <Text style={styles.backBtnText}>‹ Geri</Text>
        </TouchableOpacity>
      )}
      <Text style={styles.headerTitle}>{title}</Text>
    </View>
  );
}
