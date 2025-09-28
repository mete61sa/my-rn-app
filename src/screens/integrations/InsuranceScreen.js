// Sigorta Yönetimi Ekranı
// Poliçe yönetimi, prim takibi, hasar süreçleri, yenileme hatırlatmaları

import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  TextInput, 
  Alert, 
  RefreshControl,
  Modal 
} from 'react-native';
import { styles } from '../../constants/styles';
import { useLanguage } from '../../context/AppContext';
import insuranceManagement from '../../utils/integrations/InsuranceManagement';
import { formatAmount } from '../../utils/helpers';

export default function InsuranceScreen({ themed, isDark }) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('policies');
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  
  // State'ler
  const [policies, setPolicies] = useState([]);
  const [premiums, setPremiums] = useState([]);
  const [claims, setClaims] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [policySummary, setPolicySummary] = useState({});
  
  // Form state'leri
  const [newPolicy, setNewPolicy] = useState({
    type: 'health',
    company: '',
    policyNumber: '',
    holderName: '',
    startDate: '',
    endDate: '',
    coverageAmount: '',
    premium: '',
    premiumFrequency: 'annual',
    deductible: ''
  });
  
  const [newClaim, setNewClaim] = useState({
    policyId: '',
    incidentDate: '',
    claimAmount: '',
    description: '',
    category: 'accident'
  });

  const [newPremium, setNewPremium] = useState({
    policyId: '',
    amount: '',
    dueDate: '',
    paymentMethod: 'bank_transfer'
  });

  const tabs = [
    { id: 'policies', label: 'Poliçeler', icon: '📋' },
    { id: 'claims', label: 'Hasarlar', icon: '🚨' },
    { id: 'premiums', label: 'Primler', icon: '💰' },
    { id: 'reminders', label: 'Hatırlatmalar', icon: '⏰' },
    { id: 'reports', label: 'Raporlar', icon: '📊' }
  ];

  const policyTypes = [
    { value: 'health', label: 'Sağlık', icon: '🏥' },
    { value: 'auto', label: 'Araç', icon: '🚗' },
    { value: 'home', label: 'Konut', icon: '🏠' },
    { value: 'life', label: 'Hayat', icon: '👤' },
    { value: 'travel', label: 'Seyahat', icon: '✈️' },
    { value: 'business', label: 'İş', icon: '🏢' }
  ];

  const claimCategories = [
    { value: 'accident', label: 'Kaza', icon: '🚨' },
    { value: 'theft', label: 'Hırsızlık', icon: '🔓' },
    { value: 'damage', label: 'Hasar', icon: '💥' },
    { value: 'medical', label: 'Tıbbi', icon: '🏥' },
    { value: 'other', label: 'Diğer', icon: '📁' }
  ];

  const claimStatuses = [
    { value: 'submitted', label: 'Başvuruldu', color: '#ffa500' },
    { value: 'under_review', label: 'İnceleniyor', color: '#2196f3' },
    { value: 'approved', label: 'Onaylandı', color: '#4caf50' },
    { value: 'rejected', label: 'Reddedildi', color: '#f44336' },
    { value: 'paid', label: 'Ödendi', color: '#4CDF20' }
  ];

  useEffect(() => {
    loadInsuranceData();
  }, []);

  const loadInsuranceData = async () => {
    setRefreshing(true);
    try {
      // Mock data yükle
      const mockPolicies = insuranceManagement.getMockPolicies();
      const mockClaims = insuranceManagement.getMockClaims();
      
      mockPolicies.forEach(policy => {
        insuranceManagement.addPolicy(policy);
      });

      mockClaims.forEach(claim => {
        insuranceManagement.addClaim(claim);
      });

      setPolicies(insuranceManagement.policies);
      setPremiums(insuranceManagement.premiums);
      setClaims(insuranceManagement.claims);
      setReminders(insuranceManagement.reminders);
      setPolicySummary(insuranceManagement.getPolicySummary());
    } catch (error) {
      console.error('Sigorta veriler yüklenirken hata:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const onRefresh = async () => {
    await loadInsuranceData();
  };

  const handleAddPolicy = () => {
    if (!newPolicy.company || !newPolicy.policyNumber || !newPolicy.holderName) {
      Alert.alert('Hata', 'Lütfen gerekli alanları doldurun');
      return;
    }

    const result = insuranceManagement.addPolicy({
      ...newPolicy,
      coverageAmount: parseFloat(newPolicy.coverageAmount) || 0,
      premium: parseFloat(newPolicy.premium) || 0,
      deductible: parseFloat(newPolicy.deductible) || 0
    });

    if (result.success) {
      Alert.alert('Başarılı', 'Poliçe eklendi');
      setNewPolicy({
        type: 'health', company: '', policyNumber: '', holderName: '',
        startDate: '', endDate: '', coverageAmount: '', premium: '',
        premiumFrequency: 'annual', deductible: ''
      });
      setShowModal(false);
      loadInsuranceData();
    } else {
      Alert.alert('Hata', result.message);
    }
  };

  const handleAddClaim = () => {
    if (!newClaim.policyId || !newClaim.description || !newClaim.claimAmount) {
      Alert.alert('Hata', 'Lütfen tüm alanları doldurun');
      return;
    }

    const result = insuranceManagement.addClaim({
      ...newClaim,
      claimAmount: parseFloat(newClaim.claimAmount)
    });

    if (result.success) {
      Alert.alert('Başarılı', 'Hasar kaydı eklendi');
      setNewClaim({ policyId: '', incidentDate: '', claimAmount: '', description: '', category: 'accident' });
      setShowModal(false);
      loadInsuranceData();
    } else {
      Alert.alert('Hata', result.message);
    }
  };

  const handleAddPremium = () => {
    if (!newPremium.policyId || !newPremium.amount) {
      Alert.alert('Hata', 'Lütfen tüm alanları doldurun');
      return;
    }

    const result = insuranceManagement.addPremiumPayment({
      ...newPremium,
      amount: parseFloat(newPremium.amount)
    });

    if (result.success) {
      Alert.alert('Başarılı', 'Prim ödemesi eklendi');
      setNewPremium({ policyId: '', amount: '', dueDate: '', paymentMethod: 'bank_transfer' });
      setShowModal(false);
      loadInsuranceData();
    } else {
      Alert.alert('Hata', result.message);
    }
  };

  const formatPrice = (price) => {
    return formatAmount(price, 'TL');
  };

  const getPolicyTypeIcon = (type) => {
    const typeObj = policyTypes.find(t => t.value === type);
    return typeObj ? typeObj.icon : '📋';
  };

  const getClaimCategoryIcon = (category) => {
    const categoryObj = claimCategories.find(c => c.value === category);
    return categoryObj ? categoryObj.icon : '📁';
  };

  const getClaimStatusColor = (status) => {
    const statusObj = claimStatuses.find(s => s.value === status);
    return statusObj ? statusObj.color : themed.textSecondary;
  };

  const getClaimStatusLabel = (status) => {
    const statusObj = claimStatuses.find(s => s.value === status);
    return statusObj ? statusObj.label : status;
  };

  const renderPolicies = () => (
    <View style={{ gap: 16 }}>
      {/* Poliçe Özeti */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 16 }]}>
          📊 Poliçe Özeti
        </Text>
        
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Aktif Poliçeler
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: '600' }]}>
              {policySummary.activePolicies || 0} adet
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Toplam Teminat
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: '600' }]}>
              {formatPrice(policySummary.totalCoverageAmount || 0)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Yıllık Prim
            </Text>
            <Text style={[styles.cardSubtitle, { color: '#ff6b6b', fontWeight: '600' }]}>
              {formatPrice(policySummary.totalAnnualPremium || 0)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Yaklaşan Yenilemeler
            </Text>
            <Text style={[styles.cardSubtitle, { color: '#ffa500', fontWeight: '600' }]}>
              {(policySummary.upcomingRenewals || []).length} adet
            </Text>
          </View>
        </View>
      </View>

      {/* Poliçe Listesi */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600' }]}>
            📋 Poliçelerim
          </Text>
          <TouchableOpacity
            onPress={() => {
              setModalType('addPolicy');
              setShowModal(true);
            }}
            style={{
              backgroundColor: themed.primary,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 8
            }}
          >
            <Text style={{ color: '#000', fontWeight: '600', fontSize: 14 }}>+ Ekle</Text>
          </TouchableOpacity>
        </View>

        {policies.length === 0 ? (
          <Text style={{ color: themed.textSecondary, textAlign: 'center', padding: 20 }}>
            Henüz poliçe eklenmemiş
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {policies.map((policy) => (
              <View key={policy.id} style={{
                backgroundColor: themed.background,
                padding: 16,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: themed.border
              }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ fontSize: 24, marginRight: 12 }}>
                      {getPolicyTypeIcon(policy.type)}
                    </Text>
                    <View>
                      <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                        {policy.company}
                      </Text>
                      <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                        {policy.policyNumber} • {insuranceManagement.getPolicyTypeName(policy.type)}
                      </Text>
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                      {formatPrice(policy.coverageAmount)}
                    </Text>
                    <Text style={{ color: policy.status === 'active' ? '#4CDF20' : '#ff6b6b', fontSize: 12, fontWeight: '600' }}>
                      {policy.status === 'active' ? 'Aktif' : 'Pasif'}
                    </Text>
                  </View>
                </View>
                
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                    Başlangıç: {new Date(policy.startDate).toLocaleDateString('tr-TR')}
                  </Text>
                  <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                    Bitiş: {new Date(policy.endDate).toLocaleDateString('tr-TR')}
                  </Text>
                </View>
                
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                    Prim: {formatPrice(policy.premium)} ({policy.premiumFrequency})
                  </Text>
                  <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                    Muafiyet: {formatPrice(policy.deductible)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );

  const renderClaims = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600' }]}>
            🚨 Hasar Kayıtları
          </Text>
          <TouchableOpacity
            onPress={() => {
              setModalType('addClaim');
              setShowModal(true);
            }}
            style={{
              backgroundColor: themed.primary,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 8
            }}
          >
            <Text style={{ color: '#000', fontWeight: '600', fontSize: 14 }}>+ Ekle</Text>
          </TouchableOpacity>
        </View>

        {claims.length === 0 ? (
          <Text style={{ color: themed.textSecondary, textAlign: 'center', padding: 20 }}>
            Henüz hasar kaydı eklenmemiş
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {claims.map((claim) => {
              const policy = policies.find(p => p.id === claim.policyId);
              return (
                <View key={claim.id} style={{
                  backgroundColor: themed.background,
                  padding: 16,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: themed.border
                }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={{ fontSize: 24, marginRight: 12 }}>
                        {getClaimCategoryIcon(claim.category)}
                      </Text>
                      <View>
                        <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                          {claim.claimNumber}
                        </Text>
                        <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                          {policy?.company || 'Bilinmeyen Poliçe'} • {new Date(claim.incidentDate).toLocaleDateString('tr-TR')}
                        </Text>
                      </View>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                        {formatPrice(claim.claimAmount)}
                      </Text>
                      <Text style={{ color: getClaimStatusColor(claim.status), fontSize: 12, fontWeight: '600' }}>
                        {getClaimStatusLabel(claim.status)}
                      </Text>
                    </View>
                  </View>
                  
                  <Text style={{ color: themed.textSecondary, fontSize: 12, marginBottom: 8 }}>
                    {claim.description}
                  </Text>
                  
                  {claim.approvedAmount > 0 && (
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                        Onaylanan Tutar
                      </Text>
                      <Text style={{ color: '#4CDF20', fontSize: 12, fontWeight: '600' }}>
                        {formatPrice(claim.approvedAmount)}
                      </Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );

  const renderPremiums = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600' }]}>
            💰 Prim Ödemeleri
          </Text>
          <TouchableOpacity
            onPress={() => {
              setModalType('addPremium');
              setShowModal(true);
            }}
            style={{
              backgroundColor: themed.primary,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 8
            }}
          >
            <Text style={{ color: '#000', fontWeight: '600', fontSize: 14 }}>+ Ekle</Text>
          </TouchableOpacity>
        </View>

        {premiums.length === 0 ? (
          <Text style={{ color: themed.textSecondary, textAlign: 'center', padding: 20 }}>
            Henüz prim ödemesi eklenmemiş
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {premiums.map((premium) => {
              const policy = policies.find(p => p.id === premium.policyId);
              return (
                <View key={premium.id} style={{
                  backgroundColor: themed.background,
                  padding: 16,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: themed.border
                }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={{ fontSize: 24, marginRight: 12 }}>💰</Text>
                      <View>
                        <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                          {policy?.company || 'Bilinmeyen Poliçe'}
                        </Text>
                        <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                          {new Date(premium.paymentDate).toLocaleDateString('tr-TR')} • {premium.status === 'paid' ? 'Ödendi' : 'Bekliyor'}
                        </Text>
                      </View>
                    </View>
                    <Text style={{ color: premium.status === 'paid' ? '#4CDF20' : '#ff6b6b', fontSize: 16, fontWeight: '600' }}>
                      {formatPrice(premium.amount)}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );

  const renderReminders = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 16 }]}>
          ⏰ Hatırlatmalar
        </Text>

        {reminders.length === 0 ? (
          <Text style={{ color: themed.textSecondary, textAlign: 'center', padding: 20 }}>
            Henüz hatırlatma yok
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {reminders.map((reminder) => {
              const policy = policies.find(p => p.id === reminder.policyId);
              return (
                <View key={reminder.id} style={{
                  backgroundColor: themed.background,
                  padding: 16,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: themed.border
                }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                    <Text style={{ fontSize: 24, marginRight: 12 }}>⏰</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                        Yenileme Hatırlatması
                      </Text>
                      <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                        {policy?.company || 'Bilinmeyen Poliçe'}
                      </Text>
                    </View>
                  </View>
                  <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                    {reminder.message}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );

  const renderReports = () => (
    <View style={{ gap: 16 }}>
      {/* Hasar Oranı */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 16 }]}>
          📊 Performans Analizi
        </Text>
        
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Toplam Hasar Tutarı
            </Text>
            <Text style={[styles.cardSubtitle, { color: '#ff6b6b', fontWeight: '600' }]}>
              {formatPrice(policySummary.totalClaimAmount || 0)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Onaylanan Tutar
            </Text>
            <Text style={[styles.cardSubtitle, { color: '#4CDF20', fontWeight: '600' }]}>
              {formatPrice(policySummary.totalApprovedAmount || 0)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Hasar Oranı
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: '600' }]}>
              %{(policySummary.claimRatio || 0).toFixed(1)}
            </Text>
          </View>
        </View>
      </View>

      {/* Poliçe Türü Dağılımı */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 16 }]}>
          📋 Poliçe Türü Dağılımı
        </Text>
        
        <View style={{ gap: 12 }}>
          {Object.entries(policySummary.policiesByType || {}).map(([type, count]) => {
            if (count === 0) return null;
            const typeObj = policyTypes.find(t => t.value === type);
            return (
              <View key={type} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ fontSize: 16, marginRight: 8 }}>{typeObj?.icon}</Text>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                    {typeObj?.label}
                  </Text>
                </View>
                <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: '600' }]}>
                  {count} adet
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Yaklaşan Yenilemeler */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 16 }]}>
          ⏰ Yaklaşan Yenilemeler
        </Text>
        
        {(policySummary.upcomingRenewals || []).length === 0 ? (
          <Text style={{ color: themed.textSecondary, textAlign: 'center', padding: 20 }}>
            Yaklaşan yenileme yok
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {(policySummary.upcomingRenewals || []).map((policy) => (
              <View key={policy.id} style={{
                backgroundColor: themed.background,
                padding: 16,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: themed.border
              }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ fontSize: 20, marginRight: 12 }}>
                      {getPolicyTypeIcon(policy.type)}
                    </Text>
                    <View>
                      <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                        {policy.company}
                      </Text>
                      <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                        {insuranceManagement.getPolicyTypeName(policy.type)}
                      </Text>
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: '#ffa500', fontSize: 14, fontWeight: '600' }}>
                      {new Date(policy.endDate).toLocaleDateString('tr-TR')}
                    </Text>
                    <Text style={{ color: themed.textSecondary, fontSize: 10 }}>
                      Bitiş Tarihi
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );

  const renderModal = () => (
    <Modal visible={showModal} animationType="slide" transparent>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
        <View style={{ backgroundColor: themed.surface, borderRadius: 16, padding: 20, maxHeight: '80%' }}>
          <Text style={{ color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 20, textAlign: 'center' }}>
            {modalType === 'addPolicy' && 'Poliçe Ekle'}
            {modalType === 'addClaim' && 'Hasar Kaydı Ekle'}
            {modalType === 'addPremium' && 'Prim Ödemesi Ekle'}
          </Text>

          <ScrollView style={{ maxHeight: 400 }}>
            {modalType === 'addPolicy' && (
              <View style={{ gap: 16 }}>
                <View style={{ gap: 8 }}>
                  <Text style={{ color: themed.textPrimary, fontWeight: '600' }}>Poliçe Türü</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {policyTypes.map((type) => (
                      <TouchableOpacity
                        key={type.value}
                        onPress={() => setNewPolicy({ ...newPolicy, type: type.value })}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                          borderRadius: 8,
                          backgroundColor: newPolicy.type === type.value ? themed.primary : themed.background,
                          borderWidth: 1,
                          borderColor: themed.border,
                          flexDirection: 'row',
                          alignItems: 'center'
                        }}
                      >
                        <Text style={{ marginRight: 4, fontSize: 14 }}>{type.icon}</Text>
                        <Text style={{ 
                          color: newPolicy.type === type.value ? '#000' : themed.textPrimary,
                          fontSize: 12,
                          fontWeight: '600'
                        }}>
                          {type.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <TextInput
                  placeholder="Sigorta Şirketi"
                  value={newPolicy.company}
                  onChangeText={(text) => setNewPolicy({ ...newPolicy, company: text })}
                  style={{
                    backgroundColor: themed.background,
                    borderWidth: 1,
                    borderColor: themed.border,
                    borderRadius: 8,
                    padding: 12,
                    color: themed.textPrimary
                  }}
                />
                <TextInput
                  placeholder="Poliçe Numarası"
                  value={newPolicy.policyNumber}
                  onChangeText={(text) => setNewPolicy({ ...newPolicy, policyNumber: text })}
                  style={{
                    backgroundColor: themed.background,
                    borderWidth: 1,
                    borderColor: themed.border,
                    borderRadius: 8,
                    padding: 12,
                    color: themed.textPrimary
                  }}
                />
                <TextInput
                  placeholder="Poliçe Sahibi"
                  value={newPolicy.holderName}
                  onChangeText={(text) => setNewPolicy({ ...newPolicy, holderName: text })}
                  style={{
                    backgroundColor: themed.background,
                    borderWidth: 1,
                    borderColor: themed.border,
                    borderRadius: 8,
                    padding: 12,
                    color: themed.textPrimary
                  }}
                />
                <TextInput
                  placeholder="Teminat Tutarı (₺)"
                  value={newPolicy.coverageAmount}
                  onChangeText={(text) => setNewPolicy({ ...newPolicy, coverageAmount: text })}
                  keyboardType="numeric"
                  style={{
                    backgroundColor: themed.background,
                    borderWidth: 1,
                    borderColor: themed.border,
                    borderRadius: 8,
                    padding: 12,
                    color: themed.textPrimary
                  }}
                />
                <TextInput
                  placeholder="Prim Tutarı (₺)"
                  value={newPolicy.premium}
                  onChangeText={(text) => setNewPolicy({ ...newPolicy, premium: text })}
                  keyboardType="numeric"
                  style={{
                    backgroundColor: themed.background,
                    borderWidth: 1,
                    borderColor: themed.border,
                    borderRadius: 8,
                    padding: 12,
                    color: themed.textPrimary
                  }}
                />
                <TextInput
                  placeholder="Muafiyet (₺)"
                  value={newPolicy.deductible}
                  onChangeText={(text) => setNewPolicy({ ...newPolicy, deductible: text })}
                  keyboardType="numeric"
                  style={{
                    backgroundColor: themed.background,
                    borderWidth: 1,
                    borderColor: themed.border,
                    borderRadius: 8,
                    padding: 12,
                    color: themed.textPrimary
                  }}
                />
              </View>
            )}

            {modalType === 'addClaim' && (
              <View style={{ gap: 16 }}>
                <View style={{ gap: 8 }}>
                  <Text style={{ color: themed.textPrimary, fontWeight: '600' }}>Poliçe Seç</Text>
                  {policies.map((policy) => (
                    <TouchableOpacity
                      key={policy.id}
                      onPress={() => setNewClaim({ ...newClaim, policyId: policy.id })}
                      style={{
                        padding: 12,
                        borderRadius: 8,
                        backgroundColor: newClaim.policyId === policy.id ? themed.primary : themed.background,
                        borderWidth: 1,
                        borderColor: themed.border
                      }}
                    >
                      <Text style={{ 
                        color: newClaim.policyId === policy.id ? '#000' : themed.textPrimary,
                        fontWeight: '600'
                      }}>
                        {policy.company} - {insuranceManagement.getPolicyTypeName(policy.type)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                
                <TextInput
                  placeholder="Hasar Açıklaması"
                  value={newClaim.description}
                  onChangeText={(text) => setNewClaim({ ...newClaim, description: text })}
                  multiline
                  numberOfLines={3}
                  style={{
                    backgroundColor: themed.background,
                    borderWidth: 1,
                    borderColor: themed.border,
                    borderRadius: 8,
                    padding: 12,
                    color: themed.textPrimary,
                    textAlignVertical: 'top'
                  }}
                />
                <TextInput
                  placeholder="Hasar Tutarı (₺)"
                  value={newClaim.claimAmount}
                  onChangeText={(text) => setNewClaim({ ...newClaim, claimAmount: text })}
                  keyboardType="numeric"
                  style={{
                    backgroundColor: themed.background,
                    borderWidth: 1,
                    borderColor: themed.border,
                    borderRadius: 8,
                    padding: 12,
                    color: themed.textPrimary
                  }}
                />
              </View>
            )}

            {modalType === 'addPremium' && (
              <View style={{ gap: 16 }}>
                <View style={{ gap: 8 }}>
                  <Text style={{ color: themed.textPrimary, fontWeight: '600' }}>Poliçe Seç</Text>
                  {policies.map((policy) => (
                    <TouchableOpacity
                      key={policy.id}
                      onPress={() => setNewPremium({ ...newPremium, policyId: policy.id })}
                      style={{
                        padding: 12,
                        borderRadius: 8,
                        backgroundColor: newPremium.policyId === policy.id ? themed.primary : themed.background,
                        borderWidth: 1,
                        borderColor: themed.border
                      }}
                    >
                      <Text style={{ 
                        color: newPremium.policyId === policy.id ? '#000' : themed.textPrimary,
                        fontWeight: '600'
                      }}>
                        {policy.company} - {formatPrice(policy.premium)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                
                <TextInput
                  placeholder="Ödenen Tutar (₺)"
                  value={newPremium.amount}
                  onChangeText={(text) => setNewPremium({ ...newPremium, amount: text })}
                  keyboardType="numeric"
                  style={{
                    backgroundColor: themed.background,
                    borderWidth: 1,
                    borderColor: themed.border,
                    borderRadius: 8,
                    padding: 12,
                    color: themed.textPrimary
                  }}
                />
              </View>
            )}
          </ScrollView>

          <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
            <TouchableOpacity
              onPress={() => setShowModal(false)}
              style={{
                flex: 1,
                padding: 12,
                borderRadius: 8,
                backgroundColor: themed.background,
                borderWidth: 1,
                borderColor: themed.border
              }}
            >
              <Text style={{ color: themed.textPrimary, textAlign: 'center', fontWeight: '600' }}>
                İptal
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                if (modalType === 'addPolicy') handleAddPolicy();
                if (modalType === 'addClaim') handleAddClaim();
                if (modalType === 'addPremium') handleAddPremium();
              }}
              style={{
                flex: 1,
                padding: 12,
                borderRadius: 8,
                backgroundColor: themed.primary
              }}
            >
              <Text style={{ color: '#000', textAlign: 'center', fontWeight: '600' }}>
                Ekle
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  return (
    <View style={[styles.container, { backgroundColor: themed.background }]}>
      {/* Tab Bar */}
      <View style={[styles.tabBar, { backgroundColor: themed.surface, borderBottomColor: themed.border }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {tabs.map((tab) => (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  borderRadius: 8,
                  backgroundColor: activeTab === tab.id ? themed.primary : 'transparent',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Text style={{ marginRight: 6, fontSize: 16 }}>{tab.icon}</Text>
                <Text style={{ 
                  color: activeTab === tab.id ? '#000' : themed.textPrimary, 
                  fontWeight: '600',
                  fontSize: 14
                }}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Content */}
      <ScrollView 
        style={{ flex: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        horizontal={false}
        pagingEnabled={false}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={true}
        showsHorizontalScrollIndicator={false}
        bounces={true}
        alwaysBounceVertical={true}
      >
        <View style={{ padding: 16 }}>
          {activeTab === 'policies' && renderPolicies()}
          {activeTab === 'claims' && renderClaims()}
          {activeTab === 'premiums' && renderPremiums()}
          {activeTab === 'reminders' && renderReminders()}
          {activeTab === 'reports' && renderReports()}
        </View>
      </ScrollView>

      {renderModal()}
    </View>
  );
}
