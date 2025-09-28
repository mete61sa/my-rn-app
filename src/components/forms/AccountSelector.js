// Hesap Seçici Bileşeni
// İşlem ekleme ve transfer işlemlerinde hesap seçimi için

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Modal, FlatList, TextInput } from 'react-native';
import { styles } from '../../constants/styles';
import { ACCOUNT_TYPE_LABELS, ACCOUNT_TYPE_ICONS } from '../../utils/AccountManager';
import { formatAmount } from '../../utils/helpers';
import { useLanguage } from '../../context/AppContext';

export default function AccountSelector({
  selectedAccountId,
  onSelectAccount,
  accounts = [],
  excludeAccountId = null,
  showBalance = true,
  showType = true,
  placeholder = 'Hesap seçin',
  themed,
  isDark
}) {
  const { t } = useLanguage();
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredAccounts, setFilteredAccounts] = useState(accounts);

  // Filtrelenmiş hesapları güncelle
  useEffect(() => {
    let filtered = accounts;
    
    // Belirli hesabı hariç tut
    if (excludeAccountId) {
      filtered = filtered.filter(account => account.id !== excludeAccountId);
    }
    
    // Arama sorgusuna göre filtrele
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(account => 
        account.name.toLowerCase().includes(query) ||
        ACCOUNT_TYPE_LABELS[account.type]?.toLowerCase().includes(query)
      );
    }
    
    setFilteredAccounts(filtered);
  }, [accounts, searchQuery, excludeAccountId]);

  const selectedAccount = accounts.find(account => account.id === selectedAccountId);

  const handleSelectAccount = (account) => {
    onSelectAccount(account);
    setModalVisible(false);
    setSearchQuery('');
  };

  const renderAccountItem = ({ item: account }) => (
    <TouchableOpacity
      style={[
        styles.accountItem,
        {
          backgroundColor: themed.card,
          borderColor: themed.border,
          borderWidth: 1,
          borderRadius: 12,
          padding: 16,
          marginVertical: 4,
          marginHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between'
        }
      ]}
      onPress={() => handleSelectAccount(account)}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
        {/* Hesap ikonu */}
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: account.color || '#2196F3',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12
          }}
        >
          <Text style={{ fontSize: 18 }}>
            {ACCOUNT_TYPE_ICONS[account.type] || '💳'}
          </Text>
        </View>

        {/* Hesap bilgileri */}
        <View style={{ flex: 1 }}>
          <Text
            style={[
              styles.accountName,
              {
                color: themed.text,
                fontSize: 16,
                fontWeight: '600',
                marginBottom: 2
              }
            ]}
            numberOfLines={1}
          >
            {account.name}
          </Text>
          
          {showType && (
            <Text
              style={[
                styles.accountType,
                {
                  color: themed.textSecondary,
                  fontSize: 12
                }
              ]}
            >
              {ACCOUNT_TYPE_LABELS[account.type] || account.type}
            </Text>
          )}
        </View>
      </View>

      {/* Bakiye */}
      {showBalance && (
        <View style={{ alignItems: 'flex-end' }}>
          <Text
            style={[
              styles.accountBalance,
              {
                color: account.balance >= 0 ? '#4CAF50' : '#F44336',
                fontSize: 16,
                fontWeight: '600'
              }
            ]}
          >
            {formatAmount(account.balance, account.currency)}
          </Text>
          
          {account.type === 'credit_card' && account.creditLimit && (
            <Text
              style={[
                styles.creditLimit,
                {
                  color: themed.textSecondary,
                  fontSize: 10
                }
              ]}
            >
              Limit: {formatAmount(account.creditLimit, account.currency)}
            </Text>
          )}
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <View>
      {/* Seçili hesap gösterimi */}
      <TouchableOpacity
        style={[
          styles.accountSelector,
          {
            backgroundColor: themed.card,
            borderColor: themed.border,
            borderWidth: 1,
            borderRadius: 12,
            padding: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between'
          }
        ]}
        onPress={() => setModalVisible(true)}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          {selectedAccount ? (
            <>
              {/* Seçili hesap ikonu */}
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: selectedAccount.color || '#2196F3',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12
                }}
              >
                <Text style={{ fontSize: 16 }}>
                  {ACCOUNT_TYPE_ICONS[selectedAccount.type] || '💳'}
                </Text>
              </View>

              {/* Seçili hesap bilgileri */}
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.selectedAccountName,
                    {
                      color: themed.text,
                      fontSize: 16,
                      fontWeight: '600'
                    }
                  ]}
                  numberOfLines={1}
                >
                  {selectedAccount.name}
                </Text>
                
                {showType && (
                  <Text
                    style={[
                      styles.selectedAccountType,
                      {
                        color: themed.textSecondary,
                        fontSize: 12
                      }
                    ]}
                  >
                    {ACCOUNT_TYPE_LABELS[selectedAccount.type] || selectedAccount.type}
                  </Text>
                )}
              </View>
            </>
          ) : (
            <Text
              style={[
                styles.placeholder,
                {
                  color: themed.textSecondary,
                  fontSize: 16
                }
              ]}
            >
              {placeholder}
            </Text>
          )}
        </View>

        {/* Açılır menü ikonu */}
        <Text
          style={[
            styles.dropdownIcon,
            {
              color: themed.textSecondary,
              fontSize: 20
            }
          ]}
        >
          ▼
        </Text>
      </TouchableOpacity>

      {/* Hesap seçim modalı */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={{ flex: 1, backgroundColor: themed.background }}>
          {/* Modal başlığı */}
          <View
            style={[
              styles.modalHeader,
              {
                backgroundColor: themed.card,
                borderBottomColor: themed.border,
                borderBottomWidth: 1,
                paddingHorizontal: 16,
                paddingVertical: 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between'
              }
            ]}
          >
            <Text
              style={[
                styles.modalTitle,
                {
                  color: themed.text,
                  fontSize: 18,
                  fontWeight: '600'
                }
              ]}
            >
              {t('selectAccount')}
            </Text>
            
            <TouchableOpacity
              onPress={() => setModalVisible(false)}
              style={{
                padding: 8
              }}
            >
              <Text
                style={[
                  styles.closeButton,
                  {
                    color: themed.textSecondary,
                    fontSize: 16
                  }
                ]}
              >
                {t('cancel')}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Arama kutusu */}
          <View
            style={[
              styles.searchContainer,
              {
                backgroundColor: themed.card,
                marginHorizontal: 16,
                marginTop: 16,
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 12,
                flexDirection: 'row',
                alignItems: 'center'
              }
            ]}
          >
            <Text style={{ fontSize: 16, marginRight: 8 }}>🔍</Text>
            <TextInput
              style={[
                styles.searchInput,
                {
                  color: themed.text,
                  fontSize: 16,
                  flex: 1
                }
              ]}
              placeholder={t('searchAccounts')}
              placeholderTextColor={themed.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          {/* Hesap listesi */}
          <FlatList
            data={filteredAccounts}
            keyExtractor={(item) => item.id}
            renderItem={renderAccountItem}
            style={{ flex: 1, marginTop: 8 }}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View
                style={{
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingVertical: 40
                }}
              >
                <Text
                  style={[
                    styles.emptyText,
                    {
                      color: themed.textSecondary,
                      fontSize: 16,
                      textAlign: 'center'
                    }
                  ]}
                >
                  {searchQuery ? t('noAccountsFound') : t('noAccounts')}
                </Text>
              </View>
            }
          />
        </View>
      </Modal>
    </View>
  );
}
