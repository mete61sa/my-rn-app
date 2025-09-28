// Banka Kuralları Yöneticisi
// Otomatik kategorileme kuralları ve işlem filtreleme

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, TextInput, Alert, ScrollView, Modal } from 'react-native';
import { styles } from '../../constants/styles';
import { RULE_TYPES } from '../../utils/integrations/BankIntegration';
import { useLanguage } from '../../context/AppContext';

export default function BankRulesManager({
  rules = [],
  categories = [],
  onAddRule,
  onUpdateRule,
  onDeleteRule,
  onTestRule,
  themed,
  isDark
}) {
  const { t } = useLanguage();
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [ruleForm, setRuleForm] = useState({
    name: '',
    type: RULE_TYPES.DESCRIPTION,
    value: '',
    operator: 'contains',
    category: '',
    enabled: true
  });

  const ruleTypeLabels = {
    [RULE_TYPES.DESCRIPTION]: 'Açıklama',
    [RULE_TYPES.MERCHANT]: 'Satıcı',
    [RULE_TYPES.AMOUNT]: 'Tutar',
    [RULE_TYPES.CATEGORY]: 'Kategori'
  };

  const operatorLabels = {
    contains: 'İçerir',
    equals: 'Eşittir',
    starts_with: 'İle Başlar',
    ends_with: 'İle Biter',
    greater: 'Büyüktür',
    less: 'Küçüktür',
    between: 'Arasında'
  };

  const handleAddRule = () => {
    if (!ruleForm.name.trim() || !ruleForm.value.trim() || !ruleForm.category) {
      Alert.alert('Hata', 'Lütfen tüm alanları doldurun');
      return;
    }

    onAddRule(ruleForm);
    resetForm();
    setShowRuleModal(false);
    Alert.alert('Başarılı', 'Kural eklendi');
  };

  const handleUpdateRule = () => {
    if (!editingRule || !ruleForm.name.trim() || !ruleForm.value.trim() || !ruleForm.category) {
      Alert.alert('Hata', 'Lütfen tüm alanları doldurun');
      return;
    }

    onUpdateRule(editingRule.id, ruleForm);
    resetForm();
    setShowRuleModal(false);
    Alert.alert('Başarılı', 'Kural güncellendi');
  };

  const handleDeleteRule = (ruleId) => {
    Alert.alert(
      'Kuralı Sil',
      'Bu kuralı silmek istediğinizden emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: () => {
            onDeleteRule(ruleId);
            Alert.alert('Başarılı', 'Kural silindi');
          }
        }
      ]
    );
  };

  const handleEditRule = (rule) => {
    setEditingRule(rule);
    setRuleForm({
      name: rule.name,
      type: rule.type,
      value: rule.value,
      operator: rule.operator || 'contains',
      category: rule.category,
      enabled: rule.enabled
    });
    setShowRuleModal(true);
  };

  const handleTestRule = async (rule) => {
    try {
      const result = await onTestRule(rule);
      Alert.alert(
        'Test Sonucu',
        `Bu kural ${result.matchedTransactions} işlemle eşleşti.\n\nÖrnek işlemler:\n${result.sampleTransactions.slice(0, 3).map(tx => `• ${tx.description} (${tx.amount} TL)`).join('\n')}`
      );
    } catch (error) {
      Alert.alert('Hata', error.message);
    }
  };

  const resetForm = () => {
    setRuleForm({
      name: '',
      type: RULE_TYPES.DESCRIPTION,
      value: '',
      operator: 'contains',
      category: '',
      enabled: true
    });
    setEditingRule(null);
  };

  const getRuleTypeIcon = (type) => {
    switch (type) {
      case RULE_TYPES.DESCRIPTION:
        return '📝';
      case RULE_TYPES.MERCHANT:
        return '🏪';
      case RULE_TYPES.AMOUNT:
        return '💰';
      case RULE_TYPES.CATEGORY:
        return '🏷️';
      default:
        return '⚙️';
    }
  };

  const getRuleStatusColor = (enabled) => {
    return enabled ? '#4CAF50' : '#9E9E9E';
  };

  const getRuleStatusText = (enabled) => {
    return enabled ? 'Aktif' : 'Pasif';
  };

  return (
    <View style={{ flex: 1 }}>
      {/* Başlık ve İşlemler */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Text style={[styles.sectionTitle, { color: themed.text, fontSize: 20, fontWeight: '700' }]}>
          Banka Kuralları
        </Text>
        <TouchableOpacity
          onPress={() => {
            resetForm();
            setShowRuleModal(true);
          }}
          style={[styles.primaryBtn, { backgroundColor: themed.primary, paddingHorizontal: 12, paddingVertical: 8 }]}
        >
          <Text style={[styles.primaryBtnText, { fontSize: 12 }]}>Kural Ekle</Text>
        </TouchableOpacity>
      </View>

      {/* Kural Listesi */}
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        {rules.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 40 }}>
            <Text style={[styles.emptyText, { color: themed.textSecondary, fontSize: 16, textAlign: 'center' }]}>
              Henüz kural yok
            </Text>
            <Text style={[styles.emptyText, { color: themed.textSecondary, fontSize: 14, textAlign: 'center', marginTop: 8 }]}>
              Kural Ekle butonuna basarak başlayın
            </Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {rules.map((rule) => (
              <View
                key={rule.id}
                style={[
                  styles.cardRow,
                  {
                    borderColor: themed.border,
                    borderWidth: 1,
                    borderRadius: 12,
                    padding: 16,
                    backgroundColor: themed.card
                  }
                ]}
              >
                {/* Kural Başlığı */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                  <Text style={{ fontSize: 20, marginRight: 8 }}>
                    {getRuleTypeIcon(rule.type)}
                  </Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.cardTitle, { color: themed.text, fontSize: 16, fontWeight: '600' }]}>
                      {rule.name}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                      <View
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: getRuleStatusColor(rule.enabled),
                          marginRight: 4
                        }}
                      />
                      <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                        {getRuleStatusText(rule.enabled)}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Kural Detayları */}
                <View style={{ marginBottom: 12 }}>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12, marginBottom: 4 }]}>
                    Kural: {ruleTypeLabels[rule.type]} {operatorLabels[rule.operator]} "{rule.value}"
                  </Text>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary, fontSize: 12 }]}>
                    Kategori: {rule.category}
                  </Text>
                </View>

                {/* İşlem Butonları */}
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity
                    onPress={() => handleTestRule(rule)}
                    style={[
                      styles.primaryBtn,
                      {
                        backgroundColor: '#2196F3',
                        flex: 1,
                        paddingVertical: 8
                      }
                    ]}
                  >
                    <Text style={[styles.primaryBtnText, { color: '#FFFFFF', fontSize: 12 }]}>
                      Test Et
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleEditRule(rule)}
                    style={[
                      styles.primaryBtn,
                      {
                        backgroundColor: '#FF9800',
                        flex: 1,
                        paddingVertical: 8
                      }
                    ]}
                  >
                    <Text style={[styles.primaryBtnText, { color: '#FFFFFF', fontSize: 12 }]}>
                      Düzenle
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleDeleteRule(rule.id)}
                    style={[
                      styles.primaryBtn,
                      {
                        backgroundColor: '#F44336',
                        flex: 1,
                        paddingVertical: 8
                      }
                    ]}
                  >
                    <Text style={[styles.primaryBtnText, { color: '#FFFFFF', fontSize: 12 }]}>
                      Sil
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Kural Ekleme/Düzenleme Modalı */}
      <Modal
        visible={showRuleModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowRuleModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: themed.background }}>
          {/* Modal Başlığı */}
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
            <Text style={[styles.modalTitle, { color: themed.text, fontSize: 18, fontWeight: '600' }]}>
              {editingRule ? 'Kural Düzenle' : 'Kural Ekle'}
            </Text>
            <TouchableOpacity onPress={() => setShowRuleModal(false)} style={{ padding: 8 }}>
              <Text style={[styles.closeButton, { color: themed.textSecondary, fontSize: 16 }]}>İptal</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={{ flex: 1, padding: 16 }}>
            <View style={{ gap: 16 }}>
              {/* Kural Adı */}
              <View>
                <Text style={[styles.fieldLabel, { color: themed.text, fontSize: 16, fontWeight: '600', marginBottom: 8 }]}>
                  Kural Adı
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      color: themed.text,
                      backgroundColor: themed.card,
                      borderColor: themed.border,
                      borderWidth: 1,
                      borderRadius: 12,
                      padding: 16
                    }
                  ]}
                  value={ruleForm.name}
                  onChangeText={(text) => setRuleForm(prev => ({ ...prev, name: text }))}
                  placeholder="Kural adını girin"
                  placeholderTextColor={themed.textSecondary}
                />
              </View>

              {/* Kural Türü */}
              <View>
                <Text style={[styles.fieldLabel, { color: themed.text, fontSize: 16, fontWeight: '600', marginBottom: 8 }]}>
                  Kural Türü
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {Object.entries(ruleTypeLabels).map(([type, label]) => (
                    <TouchableOpacity
                      key={type}
                      onPress={() => setRuleForm(prev => ({ ...prev, type }))}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 16,
                        borderWidth: 1,
                        borderColor: themed.border,
                        backgroundColor: ruleForm.type === type ? themed.primary : 'transparent',
                        flexDirection: 'row',
                        alignItems: 'center'
                      }}
                    >
                      <Text style={{ marginRight: 4, fontSize: 16 }}>
                        {getRuleTypeIcon(type)}
                      </Text>
                      <Text style={{ color: ruleForm.type === type ? '#000' : themed.text, fontSize: 12, fontWeight: '500' }}>
                        {label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Operatör (Sadece metin türleri için) */}
              {(ruleForm.type === RULE_TYPES.DESCRIPTION || ruleForm.type === RULE_TYPES.MERCHANT) && (
                <View>
                  <Text style={[styles.fieldLabel, { color: themed.text, fontSize: 16, fontWeight: '600', marginBottom: 8 }]}>
                    Operatör
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {Object.entries(operatorLabels).map(([operator, label]) => (
                      <TouchableOpacity
                        key={operator}
                        onPress={() => setRuleForm(prev => ({ ...prev, operator }))}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                          borderRadius: 16,
                          borderWidth: 1,
                          borderColor: themed.border,
                          backgroundColor: ruleForm.operator === operator ? themed.primary : 'transparent'
                        }}
                      >
                        <Text style={{ color: ruleForm.operator === operator ? '#000' : themed.text, fontSize: 12, fontWeight: '500' }}>
                          {label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              {/* Değer */}
              <View>
                <Text style={[styles.fieldLabel, { color: themed.text, fontSize: 16, fontWeight: '600', marginBottom: 8 }]}>
                  Değer
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      color: themed.text,
                      backgroundColor: themed.card,
                      borderColor: themed.border,
                      borderWidth: 1,
                      borderRadius: 12,
                      padding: 16
                    }
                  ]}
                  value={ruleForm.value}
                  onChangeText={(text) => setRuleForm(prev => ({ ...prev, value: text }))}
                  placeholder={
                    ruleForm.type === RULE_TYPES.AMOUNT 
                      ? "Tutar (örn: 100)" 
                      : "Değer girin"
                  }
                  placeholderTextColor={themed.textSecondary}
                  keyboardType={ruleForm.type === RULE_TYPES.AMOUNT ? 'numeric' : 'default'}
                />
              </View>

              {/* Kategori */}
              <View>
                <Text style={[styles.fieldLabel, { color: themed.text, fontSize: 16, fontWeight: '600', marginBottom: 8 }]}>
                  Kategori
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {categories.map((category) => (
                    <TouchableOpacity
                      key={category.id}
                      onPress={() => setRuleForm(prev => ({ ...prev, category: category.name }))}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 16,
                        borderWidth: 1,
                        borderColor: themed.border,
                        backgroundColor: ruleForm.category === category.name ? themed.primary : 'transparent',
                        flexDirection: 'row',
                        alignItems: 'center'
                      }}
                    >
                      <Text style={{ marginRight: 4, fontSize: 16 }}>{category.emoji}</Text>
                      <Text style={{ color: ruleForm.category === category.name ? '#000' : themed.text, fontSize: 12, fontWeight: '500' }}>
                        {category.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Durum */}
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={[styles.fieldLabel, { color: themed.text, fontSize: 16, fontWeight: '600' }]}>
                  Kuralı Etkinleştir
                </Text>
                <TouchableOpacity
                  onPress={() => setRuleForm(prev => ({ ...prev, enabled: !prev.enabled }))}
                  style={{
                    width: 50,
                    height: 30,
                    borderRadius: 15,
                    backgroundColor: ruleForm.enabled ? '#4CAF50' : '#9E9E9E',
                    alignItems: ruleForm.enabled ? 'flex-end' : 'flex-start',
                    justifyContent: 'center',
                    paddingHorizontal: 2
                  }}
                >
                  <View
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 13,
                      backgroundColor: '#FFFFFF',
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.25,
                      shadowRadius: 3.84,
                      elevation: 5
                    }}
                  />
                </TouchableOpacity>
              </View>

              {/* Kaydet Butonu */}
              <TouchableOpacity
                onPress={editingRule ? handleUpdateRule : handleAddRule}
                style={[styles.primaryBtn, { backgroundColor: themed.primary, padding: 16, borderRadius: 12 }]}
              >
                <Text style={[styles.primaryBtnText, { fontSize: 16, fontWeight: '600' }]}>
                  {editingRule ? 'Güncelle' : 'Ekle'}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
