import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { styles } from '../../constants/styles';

export default function OnboardingScreen({ themed, isDark, onComplete }) {
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: themed.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: themed.textPrimary, fontSize: 24, fontWeight: 'bold', marginBottom: 20 }}>
          Bütçe Uygulamasına Hoş Geldiniz
        </Text>
        <TouchableOpacity 
          style={[styles.primaryBtn, { backgroundColor: themed.primary }]}
          onPress={onComplete}
        >
          <Text style={styles.primaryBtnText}>Başla</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
