import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, FlatList } from 'react-native';
import { styles } from '../../constants/styles';

export default function AccountSelector({ 
  selectedAccount, 
  onSelectAccount, 
  accounts = [], 
  themed,
  placeholder = "Hesap Seçin"
}) {
  const [isVisible, setIsVisible] = useState(false);

  const handleSelect = (account) => {
    onSelectAccount(account);
    setIsVisible(false);
  };

  return (
    <View>
      <TouchableOpacity
        style={[
          styles.input,
          {
            backgroundColor: themed.surface,
            borderColor: themed.border,
            borderWidth: 1,
            borderRadius: 8,
            paddingHorizontal: 16,
            paddingVertical: 12,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center'
          }
        ]}
        onPress={() => setIsVisible(true)}
      >
        <Text style={{ 
          color: selectedAccount ? themed.textPrimary : themed.textSecondary,
          fontSize: 16
        }}>
          {selectedAccount ? selectedAccount.name : placeholder}
        </Text>
        <Text style={{ color: themed.textSecondary, fontSize: 16 }}>▼</Text>
      </TouchableOpacity>

      <Modal
        visible={isVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsVisible(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'flex-end'
        }}>
          <View style={{
            backgroundColor: themed.surface,
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            padding: 20,
            maxHeight: '70%'
          }}>
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 20
            }}>
              <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>
                Hesap Seçin
              </Text>
              <TouchableOpacity onPress={() => setIsVisible(false)}>
                <Text style={{ color: themed.textSecondary, fontSize: 18 }}>✕</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={accounts}
              keyExtractor={(item) => item.id?.toString() || item.name}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={{
                    padding: 16,
                    borderBottomWidth: 1,
                    borderBottomColor: themed.border,
                    backgroundColor: selectedAccount?.id === item.id ? themed.primary + '20' : 'transparent'
                  }}
                  onPress={() => handleSelect(item)}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ fontSize: 24, marginRight: 12 }}>
                      {item.icon || '🏦'}
                    </Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>
                        {item.name}
                      </Text>
                      {item.balance !== undefined && (
                        <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                          Bakiye: {item.balance.toLocaleString()} ₺
                        </Text>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <View style={{ padding: 20, alignItems: 'center' }}>
                  <Text style={{ color: themed.textSecondary, fontSize: 16 }}>
                    Henüz hesap eklenmemiş
                  </Text>
                </View>
              }
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}
