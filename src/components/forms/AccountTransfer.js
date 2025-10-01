import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, Alert } from 'react-native';
import { styles } from '../../constants/styles';

export default function AccountTransfer({ 
  fromAccount, 
  toAccount, 
  onTransfer, 
  themed,
  accounts = []
}) {
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleTransfer = async () => {
    if (!fromAccount || !toAccount) {
      Alert.alert('Hata', 'Lütfen kaynak ve hedef hesapları seçin');
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Hata', 'Lütfen geçerli bir tutar girin');
      return;
    }

    if (fromAccount.id === toAccount.id) {
      Alert.alert('Hata', 'Kaynak ve hedef hesap aynı olamaz');
      return;
    }

    setIsLoading(true);
    try {
      await onTransfer({
        fromAccountId: fromAccount.id,
        toAccountId: toAccount.id,
        amount: parseFloat(amount),
        description: description || 'Hesap transferi',
        type: 'transfer',
        date: new Date().toISOString()
      });

      // Formu temizle
      setAmount('');
      setDescription('');
      
      Alert.alert('Başarılı', 'Transfer işlemi tamamlandı');
    } catch (error) {
      Alert.alert('Hata', 'Transfer işlemi başarısız oldu');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
      <Text style={[styles.sectionTitle, { color: themed.textPrimary, marginBottom: 20 }]}>
        💸 Hesap Transferi
      </Text>

      {/* Kaynak Hesap */}
      <View style={{ marginBottom: 16 }}>
        <Text style={[styles.cardSubtitle, { color: themed.textSecondary, marginBottom: 8 }]}>
          Kaynak Hesap
        </Text>
        <View style={{
          backgroundColor: themed.background,
          borderWidth: 1,
          borderColor: themed.border,
          borderRadius: 8,
          padding: 12,
          flexDirection: 'row',
          alignItems: 'center'
        }}>
          <Text style={{ fontSize: 24, marginRight: 12 }}>
            {fromAccount?.icon || '🏦'}
          </Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>
              {fromAccount?.name || 'Hesap seçin'}
            </Text>
            {fromAccount?.balance !== undefined && (
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                Bakiye: {fromAccount.balance.toLocaleString()} ₺
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* Hedef Hesap */}
      <View style={{ marginBottom: 16 }}>
        <Text style={[styles.cardSubtitle, { color: themed.textSecondary, marginBottom: 8 }]}>
          Hedef Hesap
        </Text>
        <View style={{
          backgroundColor: themed.background,
          borderWidth: 1,
          borderColor: themed.border,
          borderRadius: 8,
          padding: 12,
          flexDirection: 'row',
          alignItems: 'center'
        }}>
          <Text style={{ fontSize: 24, marginRight: 12 }}>
            {toAccount?.icon || '🏦'}
          </Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>
              {toAccount?.name || 'Hesap seçin'}
            </Text>
            {toAccount?.balance !== undefined && (
              <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                Bakiye: {toAccount.balance.toLocaleString()} ₺
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* Tutar */}
      <View style={{ marginBottom: 16 }}>
        <Text style={[styles.cardSubtitle, { color: themed.textSecondary, marginBottom: 8 }]}>
          Transfer Tutarı
        </Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: themed.background,
              borderColor: themed.border,
              borderWidth: 1,
              borderRadius: 8,
              paddingHorizontal: 16,
              paddingVertical: 12,
              color: themed.textPrimary,
              fontSize: 16
            }
          ]}
          placeholder="0.00"
          placeholderTextColor={themed.textSecondary}
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
        />
      </View>

      {/* Açıklama */}
      <View style={{ marginBottom: 20 }}>
        <Text style={[styles.cardSubtitle, { color: themed.textSecondary, marginBottom: 8 }]}>
          Açıklama (Opsiyonel)
        </Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: themed.background,
              borderColor: themed.border,
              borderWidth: 1,
              borderRadius: 8,
              paddingHorizontal: 16,
              paddingVertical: 12,
              color: themed.textPrimary,
              fontSize: 16
            }
          ]}
          placeholder="Transfer açıklaması"
          placeholderTextColor={themed.textSecondary}
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={2}
        />
      </View>

      {/* Transfer Butonu */}
      <TouchableOpacity
        style={[
          styles.primaryBtn,
          {
            backgroundColor: themed.primary,
            opacity: isLoading ? 0.7 : 1
          }
        ]}
        onPress={handleTransfer}
        disabled={isLoading}
      >
        <Text style={styles.primaryBtnText}>
          {isLoading ? '⏳ Transfer ediliyor...' : '💸 Transfer Et'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
