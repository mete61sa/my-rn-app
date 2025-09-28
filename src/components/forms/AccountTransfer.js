// Hesap Transfer Bileşeni
// Hesaplar arası para transferi için

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, TextInput, Alert, ScrollView } from 'react-native';
import { styles } from '../../constants/styles';
import { formatAmount } from '../../utils/helpers';
import { useLanguage } from '../../context/AppContext';
import AccountSelector from './AccountSelector';

export default function AccountTransfer({
  accounts = [],
  onTransfer,
  themed,
  isDark
}) {
  const { t } = useLanguage();
  const [fromAccountId, setFromAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const fromAccount = accounts.find(acc => acc.id === fromAccountId);
  const toAccount = accounts.find(acc => acc.id === toAccountId);

  // Form validasyonu
  const isFormValid = fromAccountId && toAccountId && amount && parseFloat(amount) > 0;

  // Transfer işlemi
  const handleTransfer = async () => {
    if (!isFormValid) {
      Alert.alert(t('error'), t('fillAllFields'));
      return;
    }

    if (fromAccountId === toAccountId) {
      Alert.alert(t('error'), t('sameAccountTransfer'));
      return;
    }

    const transferAmount = parseFloat(amount);
    
    // Bakiye kontrolü
    if (fromAccount.type !== 'credit_card' && fromAccount.balance < transferAmount) {
      Alert.alert(t('error'), t('insufficientBalance'));
      return;
    }

    // Kredi kartı limit kontrolü
    if (fromAccount.type === 'credit_card' && fromAccount.creditLimit) {
      const newBalance = fromAccount.balance + transferAmount;
      if (newBalance > fromAccount.creditLimit) {
        Alert.alert(t('error'), t('creditLimitExceeded'));
        return;
      }
    }

    setIsLoading(true);

    try {
      await onTransfer(fromAccountId, toAccountId, transferAmount, description);
      
      // Formu temizle
      setFromAccountId('');
      setToAccountId('');
      setAmount('');
      setDescription('');
      
      Alert.alert(t('success'), t('transferCompleted'));
    } catch (error) {
      Alert.alert(t('error'), error.message || t('transferFailed'));
    } finally {
      setIsLoading(false);
    }
  };

  // Hızlı tutar butonları
  const quickAmounts = [100, 500, 1000, 5000];

  return (
    <ScrollView
      style={[
        styles.transferContainer,
        {
          backgroundColor: themed.background,
          flex: 1
        }
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Başlık */}
      <View style={{ padding: 16 }}>
        <Text
          style={[
            styles.transferTitle,
            {
              color: themed.text,
              fontSize: 24,
              fontWeight: '700',
              marginBottom: 8
            }
          ]}
        >
          {t('accountTransfer')}
        </Text>
        
        <Text
          style={[
            styles.transferSubtitle,
            {
              color: themed.textSecondary,
              fontSize: 16
            }
          ]}
        >
          {t('transferBetweenAccounts')}
        </Text>
      </View>

      {/* Gönderen hesap */}
      <View style={{ paddingHorizontal: 16, marginBottom: 16 }}>
        <Text
          style={[
            styles.fieldLabel,
            {
              color: themed.text,
              fontSize: 16,
              fontWeight: '600',
              marginBottom: 8
            }
          ]}
        >
          {t('fromAccount')}
        </Text>
        
        <AccountSelector
          selectedAccountId={fromAccountId}
          onSelectAccount={(account) => setFromAccountId(account.id)}
          accounts={accounts}
          excludeAccountId={toAccountId}
          themed={themed}
          isDark={isDark}
          placeholder={t('selectFromAccount')}
        />
        
        {fromAccount && (
          <View
            style={[
              styles.accountInfo,
              {
                backgroundColor: themed.card,
                borderRadius: 8,
                padding: 12,
                marginTop: 8,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center'
              }
            ]}
          >
            <Text
              style={[
                styles.balanceLabel,
                {
                  color: themed.textSecondary,
                  fontSize: 14
                }
              ]}
            >
              {t('availableBalance')}:
            </Text>
            
            <Text
              style={[
                styles.balanceAmount,
                {
                  color: fromAccount.balance >= 0 ? '#4CAF50' : '#F44336',
                  fontSize: 16,
                  fontWeight: '600'
                }
              ]}
            >
              {formatAmount(fromAccount.balance, fromAccount.currency)}
            </Text>
          </View>
        )}
      </View>

      {/* Alıcı hesap */}
      <View style={{ paddingHorizontal: 16, marginBottom: 16 }}>
        <Text
          style={[
            styles.fieldLabel,
            {
              color: themed.text,
              fontSize: 16,
              fontWeight: '600',
              marginBottom: 8
            }
          ]}
        >
          {t('toAccount')}
        </Text>
        
        <AccountSelector
          selectedAccountId={toAccountId}
          onSelectAccount={(account) => setToAccountId(account.id)}
          accounts={accounts}
          excludeAccountId={fromAccountId}
          themed={themed}
          isDark={isDark}
          placeholder={t('selectToAccount')}
        />
      </View>

      {/* Transfer tutarı */}
      <View style={{ paddingHorizontal: 16, marginBottom: 16 }}>
        <Text
          style={[
            styles.fieldLabel,
            {
              color: themed.text,
              fontSize: 16,
              fontWeight: '600',
              marginBottom: 8
            }
          ]}
        >
          {t('transferAmount')}
        </Text>
        
        <TextInput
          style={[
            styles.amountInput,
            {
              backgroundColor: themed.card,
              borderColor: themed.border,
              borderWidth: 1,
              borderRadius: 12,
              padding: 16,
              color: themed.text,
              fontSize: 18,
              fontWeight: '600'
            }
          ]}
          placeholder="0.00"
          placeholderTextColor={themed.textSecondary}
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
          returnKeyType="done"
        />
        
        {/* Hızlı tutar butonları */}
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            marginTop: 12,
            gap: 8
          }}
        >
          {quickAmounts.map((quickAmount) => (
            <TouchableOpacity
              key={quickAmount}
              style={[
                styles.quickAmountButton,
                {
                  backgroundColor: themed.card,
                  borderColor: themed.border,
                  borderWidth: 1,
                  borderRadius: 20,
                  paddingHorizontal: 16,
                  paddingVertical: 8
                }
              ]}
              onPress={() => setAmount(quickAmount.toString())}
            >
              <Text
                style={[
                  styles.quickAmountText,
                  {
                    color: themed.text,
                    fontSize: 14,
                    fontWeight: '500'
                  }
                ]}
              >
                {formatAmount(quickAmount, 'TRY')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Açıklama */}
      <View style={{ paddingHorizontal: 16, marginBottom: 24 }}>
        <Text
          style={[
            styles.fieldLabel,
            {
              color: themed.text,
              fontSize: 16,
              fontWeight: '600',
              marginBottom: 8
            }
          ]}
        >
          {t('description')} ({t('optional')})
        </Text>
        
        <TextInput
          style={[
            styles.descriptionInput,
            {
              backgroundColor: themed.card,
              borderColor: themed.border,
              borderWidth: 1,
              borderRadius: 12,
              padding: 16,
              color: themed.text,
              fontSize: 16,
              minHeight: 80,
              textAlignVertical: 'top'
            }
          ]}
          placeholder={t('transferDescription')}
          placeholderTextColor={themed.textSecondary}
          value={description}
          onChangeText={setDescription}
          multiline
          maxLength={200}
        />
      </View>

      {/* Transfer özeti */}
      {isFormValid && (
        <View
          style={[
            styles.transferSummary,
            {
              backgroundColor: themed.card,
              marginHorizontal: 16,
              borderRadius: 12,
              padding: 16,
              marginBottom: 24
            }
          ]}
        >
          <Text
            style={[
              styles.summaryTitle,
              {
                color: themed.text,
                fontSize: 16,
                fontWeight: '600',
                marginBottom: 12
              }
            ]}
          >
            {t('transferSummary')}
          </Text>
          
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: themed.textSecondary, fontSize: 14 }}>
                {t('from')}:
              </Text>
              <Text style={{ color: themed.text, fontSize: 14, fontWeight: '500' }}>
                {fromAccount?.name}
              </Text>
            </View>
            
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: themed.textSecondary, fontSize: 14 }}>
                {t('to')}:
              </Text>
              <Text style={{ color: themed.text, fontSize: 14, fontWeight: '500' }}>
                {toAccount?.name}
              </Text>
            </View>
            
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: themed.textSecondary, fontSize: 14 }}>
                {t('amount')}:
              </Text>
              <Text style={{ color: '#FF9800', fontSize: 16, fontWeight: '600' }}>
                {formatAmount(parseFloat(amount), 'TRY')}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Transfer butonu */}
      <View style={{ paddingHorizontal: 16, paddingBottom: 24 }}>
        <TouchableOpacity
          style={[
            styles.transferButton,
            {
              backgroundColor: isFormValid ? '#4CAF50' : themed.border,
              borderRadius: 12,
              padding: 16,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: isFormValid ? 1 : 0.5
            }
          ]}
          onPress={handleTransfer}
          disabled={!isFormValid || isLoading}
        >
          <Text
            style={[
              styles.transferButtonText,
              {
                color: isFormValid ? '#FFFFFF' : themed.textSecondary,
                fontSize: 18,
                fontWeight: '600'
              }
            ]}
          >
            {isLoading ? t('processing') : t('transfer')}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
