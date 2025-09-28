// Emlak Takibi Ekranı
// Gayrimenkul portföyü, kira geliri, masraf takibi, performans analizi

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
import realEstateTracking from '../../utils/integrations/RealEstateTracking';
import { formatAmount } from '../../utils/helpers';

export default function RealEstateScreen({ themed, isDark }) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('portfolio');
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  
  // State'ler
  const [properties, setProperties] = useState([]);
  const [rentalIncomes, setRentalIncomes] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [portfolioSummary, setPortfolioSummary] = useState({});
  
  // Form state'leri
  const [newProperty, setNewProperty] = useState({
    name: '',
    type: 'apartment',
    address: '',
    purchasePrice: '',
    currentValue: '',
    purchaseDate: '',
    area: '',
    rooms: '',
    status: 'owner_occupied',
    monthlyRent: ''
  });
  
  const [newExpense, setNewExpense] = useState({
    propertyId: '',
    category: 'maintenance',
    description: '',
    amount: '',
    vendor: ''
  });

  const [newIncome, setNewIncome] = useState({
    propertyId: '',
    amount: '',
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear()
  });

  const tabs = [
    { id: 'portfolio', label: 'Portföy', icon: '🏠' },
    { id: 'income', label: 'Gelir', icon: '💰' },
    { id: 'expenses', label: 'Masraf', icon: '💸' },
    { id: 'tenants', label: 'Kiracılar', icon: '👥' },
    { id: 'reports', label: 'Raporlar', icon: '📊' }
  ];

  const propertyTypes = [
    { value: 'apartment', label: 'Daire', icon: '🏢' },
    { value: 'house', label: 'Ev', icon: '🏠' },
    { value: 'commercial', label: 'Ticari', icon: '🏪' },
    { value: 'land', label: 'Arsa', icon: '🌾' }
  ];

  const propertyStatuses = [
    { value: 'owner_occupied', label: 'Kendi Kullanımı', icon: '🏠' },
    { value: 'rented', label: 'Kiralık', icon: '🔑' },
    { value: 'vacant', label: 'Boş', icon: '🚫' }
  ];

  const expenseCategories = [
    { value: 'maintenance', label: 'Bakım-Onarım', icon: '🔧' },
    { value: 'tax', label: 'Vergi', icon: '📋' },
    { value: 'insurance', label: 'Sigorta', icon: '🛡️' },
    { value: 'management', label: 'Yönetim', icon: '👔' },
    { value: 'utility', label: 'Fatura', icon: '⚡' },
    { value: 'other', label: 'Diğer', icon: '📁' }
  ];

  useEffect(() => {
    loadRealEstateData();
  }, []);

  const loadRealEstateData = async () => {
    setRefreshing(true);
    try {
      // Mock data yükle
      const mockProperties = realEstateTracking.getMockProperties();
      mockProperties.forEach(property => {
        realEstateTracking.addProperty(property);
      });

      setProperties(realEstateTracking.properties);
      setRentalIncomes(realEstateTracking.rentalIncomes);
      setExpenses(realEstateTracking.expenses);
      setTenants(realEstateTracking.tenants);
      setPortfolioSummary(realEstateTracking.getPortfolioSummary());
    } catch (error) {
      console.error('Emlak veriler yüklenirken hata:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const onRefresh = async () => {
    await loadRealEstateData();
  };

  const handleAddProperty = () => {
    if (!newProperty.name || !newProperty.address || !newProperty.purchasePrice) {
      Alert.alert('Hata', 'Lütfen gerekli alanları doldurun');
      return;
    }

    const result = realEstateTracking.addProperty({
      ...newProperty,
      purchasePrice: parseFloat(newProperty.purchasePrice),
      currentValue: parseFloat(newProperty.currentValue) || parseFloat(newProperty.purchasePrice),
      area: parseFloat(newProperty.area),
      monthlyRent: parseFloat(newProperty.monthlyRent) || 0
    });

    if (result.success) {
      Alert.alert('Başarılı', 'Emlak portföye eklendi');
      setNewProperty({
        name: '', type: 'apartment', address: '', purchasePrice: '', currentValue: '',
        purchaseDate: '', area: '', rooms: '', status: 'owner_occupied', monthlyRent: ''
      });
      setShowModal(false);
      loadRealEstateData();
    } else {
      Alert.alert('Hata', result.message);
    }
  };

  const handleAddExpense = () => {
    if (!newExpense.propertyId || !newExpense.description || !newExpense.amount) {
      Alert.alert('Hata', 'Lütfen tüm alanları doldurun');
      return;
    }

    const result = realEstateTracking.addExpense({
      ...newExpense,
      amount: parseFloat(newExpense.amount)
    });

    if (result.success) {
      Alert.alert('Başarılı', 'Masraf eklendi');
      setNewExpense({ propertyId: '', category: 'maintenance', description: '', amount: '', vendor: '' });
      setShowModal(false);
      loadRealEstateData();
    } else {
      Alert.alert('Hata', result.message);
    }
  };

  const handleAddIncome = () => {
    if (!newIncome.propertyId || !newIncome.amount) {
      Alert.alert('Hata', 'Lütfen tüm alanları doldurun');
      return;
    }

    const result = realEstateTracking.addRentalIncome({
      ...newIncome,
      amount: parseFloat(newIncome.amount),
      isPaid: true
    });

    if (result.success) {
      Alert.alert('Başarılı', 'Kira geliri eklendi');
      setNewIncome({ propertyId: '', amount: '', month: new Date().getMonth() + 1, year: new Date().getFullYear() });
      setShowModal(false);
      loadRealEstateData();
    } else {
      Alert.alert('Hata', result.message);
    }
  };

  const formatPrice = (price) => {
    return formatAmount(price, 'TL');
  };

  const getPropertyTypeIcon = (type) => {
    const typeObj = propertyTypes.find(t => t.value === type);
    return typeObj ? typeObj.icon : '🏠';
  };

  const getPropertyStatusIcon = (status) => {
    const statusObj = propertyStatuses.find(s => s.value === status);
    return statusObj ? statusObj.icon : '🏠';
  };

  const getExpenseCategoryIcon = (category) => {
    const categoryObj = expenseCategories.find(c => c.value === category);
    return categoryObj ? categoryObj.icon : '📁';
  };

  const renderPortfolio = () => (
    <View style={{ gap: 16 }}>
      {/* Portföy Özeti */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 16 }]}>
          📊 Portföy Özeti
        </Text>
        
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Toplam Emlak
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: '600' }]}>
              {portfolioSummary.propertyCount || 0} adet
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Toplam Değer
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: '600' }]}>
              {formatPrice(portfolioSummary.totalValue || 0)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Değer Artışı
            </Text>
            <Text style={[styles.cardSubtitle, { 
              color: (portfolioSummary.totalAppreciation || 0) >= 0 ? '#4CDF20' : '#ff6b6b', 
              fontWeight: '600' 
            }]}>
              {formatPrice(portfolioSummary.totalAppreciation || 0)} 
              ({(portfolioSummary.appreciationPercent || 0).toFixed(1)}%)
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Aylık Kira Geliri
            </Text>
            <Text style={[styles.cardSubtitle, { color: '#4CDF20', fontWeight: '600' }]}>
              {formatPrice(portfolioSummary.totalMonthlyRent || 0)}
            </Text>
          </View>
        </View>
      </View>

      {/* Emlak Listesi */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600' }]}>
            🏠 Emlak Portföyü
          </Text>
          <TouchableOpacity
            onPress={() => {
              setModalType('addProperty');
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

        {properties.length === 0 ? (
          <Text style={{ color: themed.textSecondary, textAlign: 'center', padding: 20 }}>
            Henüz emlak eklenmemiş
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {properties.map((property) => (
              <View key={property.id} style={{
                backgroundColor: themed.background,
                padding: 16,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: themed.border
              }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ fontSize: 24, marginRight: 12 }}>
                      {getPropertyTypeIcon(property.type)}
                    </Text>
                    <View>
                      <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                        {property.name}
                      </Text>
                      <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                        {property.address}
                      </Text>
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                      {formatPrice(property.currentValue)}
                    </Text>
                    <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                      {getPropertyStatusIcon(property.status)} {property.area}m²
                    </Text>
                  </View>
                </View>
                
                {property.status === 'rented' && (
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
                    <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                      Aylık Kira
                    </Text>
                    <Text style={{ color: '#4CDF20', fontSize: 12, fontWeight: '600' }}>
                      {formatPrice(property.monthlyRent)}
                    </Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );

  const renderIncome = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600' }]}>
            💰 Kira Gelirleri
          </Text>
          <TouchableOpacity
            onPress={() => {
              setModalType('addIncome');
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

        {rentalIncomes.length === 0 ? (
          <Text style={{ color: themed.textSecondary, textAlign: 'center', padding: 20 }}>
            Henüz kira geliri eklenmemiş
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {rentalIncomes.map((income) => {
              const property = properties.find(p => p.id === income.propertyId);
              return (
                <View key={income.id} style={{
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
                          {property?.name || 'Bilinmeyen Emlak'}
                        </Text>
                        <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                          {income.month}/{income.year} - {income.isPaid ? 'Ödendi' : 'Bekliyor'}
                        </Text>
                      </View>
                    </View>
                    <Text style={{ color: '#4CDF20', fontSize: 16, fontWeight: '600' }}>
                      {formatPrice(income.amount)}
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

  const renderExpenses = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600' }]}>
            💸 Masraflar
          </Text>
          <TouchableOpacity
            onPress={() => {
              setModalType('addExpense');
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

        {expenses.length === 0 ? (
          <Text style={{ color: themed.textSecondary, textAlign: 'center', padding: 20 }}>
            Henüz masraf eklenmemiş
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {expenses.map((expense) => {
              const property = properties.find(p => p.id === expense.propertyId);
              return (
                <View key={expense.id} style={{
                  backgroundColor: themed.background,
                  padding: 16,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: themed.border
                }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={{ fontSize: 24, marginRight: 12 }}>
                        {getExpenseCategoryIcon(expense.category)}
                      </Text>
                      <View>
                        <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                          {expense.description}
                        </Text>
                        <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                          {property?.name || 'Bilinmeyen Emlak'} • {new Date(expense.date).toLocaleDateString('tr-TR')}
                        </Text>
                      </View>
                    </View>
                    <Text style={{ color: '#ff6b6b', fontSize: 16, fontWeight: '600' }}>
                      -{formatPrice(expense.amount)}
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

  const renderTenants = () => (
    <View style={{ gap: 16 }}>
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 16 }]}>
          👥 Kiracılar
        </Text>

        {tenants.length === 0 ? (
          <Text style={{ color: themed.textSecondary, textAlign: 'center', padding: 20 }}>
            Henüz kiracı eklenmemiş
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {tenants.map((tenant) => {
              const property = properties.find(p => p.id === tenant.propertyId);
              return (
                <View key={tenant.id} style={{
                  backgroundColor: themed.background,
                  padding: 16,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: themed.border
                }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={{ fontSize: 24, marginRight: 12 }}>👤</Text>
                      <View>
                        <Text style={{ color: themed.textPrimary, fontSize: 16, fontWeight: '600' }}>
                          {tenant.name}
                        </Text>
                        <Text style={{ color: themed.textSecondary, fontSize: 12 }}>
                          {property?.name || 'Bilinmeyen Emlak'} • {formatPrice(tenant.monthlyRent)}/ay
                        </Text>
                      </View>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ color: tenant.isActive ? '#4CDF20' : '#ff6b6b', fontSize: 12, fontWeight: '600' }}>
                        {tenant.isActive ? 'Aktif' : 'Pasif'}
                      </Text>
                      <Text style={{ color: themed.textSecondary, fontSize: 10 }}>
                        {tenant.phone}
                      </Text>
                    </View>
                  </View>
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
      {/* Aylık Performans */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 16 }]}>
          📊 Bu Ay Performansı
        </Text>
        
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Net Kira Geliri
            </Text>
            <Text style={[styles.cardSubtitle, { color: '#4CDF20', fontWeight: '600' }]}>
              {formatPrice(portfolioSummary.netYearlyIncome / 12 || 0)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
              Ortalama Doluluk Oranı
            </Text>
            <Text style={[styles.cardSubtitle, { color: themed.textPrimary, fontWeight: '600' }]}>
              %{(portfolioSummary.averageOccupancyRate || 0).toFixed(1)}
            </Text>
          </View>
        </View>
      </View>

      {/* Emlak Türü Dağılımı */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 16 }]}>
          🏠 Emlak Türü Dağılımı
        </Text>
        
        <View style={{ gap: 12 }}>
          {Object.entries(portfolioSummary.propertiesByType || {}).map(([type, count]) => {
            if (count === 0) return null;
            const typeObj = propertyTypes.find(t => t.value === type);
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

      {/* Durum Dağılımı */}
      <View style={[styles.card, { backgroundColor: themed.surface, borderColor: themed.border }]}>
        <Text style={[styles.cardTitle, { color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 16 }]}>
          🔑 Durum Dağılımı
        </Text>
        
        <View style={{ gap: 12 }}>
          {Object.entries(portfolioSummary.propertiesByStatus || {}).map(([status, count]) => {
            if (count === 0) return null;
            const statusObj = propertyStatuses.find(s => s.value === status);
            return (
              <View key={status} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ fontSize: 16, marginRight: 8 }}>{statusObj?.icon}</Text>
                  <Text style={[styles.cardSubtitle, { color: themed.textSecondary }]}>
                    {statusObj?.label}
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
    </View>
  );

  const renderModal = () => (
    <Modal visible={showModal} animationType="slide" transparent>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
        <View style={{ backgroundColor: themed.surface, borderRadius: 16, padding: 20, maxHeight: '80%' }}>
          <Text style={{ color: themed.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 20, textAlign: 'center' }}>
            {modalType === 'addProperty' && 'Emlak Ekle'}
            {modalType === 'addExpense' && 'Masraf Ekle'}
            {modalType === 'addIncome' && 'Kira Geliri Ekle'}
          </Text>

          <ScrollView style={{ maxHeight: 400 }}>
            {modalType === 'addProperty' && (
              <View style={{ gap: 16 }}>
                <TextInput
                  placeholder="Emlak Adı"
                  value={newProperty.name}
                  onChangeText={(text) => setNewProperty({ ...newProperty, name: text })}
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
                  placeholder="Adres"
                  value={newProperty.address}
                  onChangeText={(text) => setNewProperty({ ...newProperty, address: text })}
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
                  placeholder="Alış Fiyatı (₺)"
                  value={newProperty.purchasePrice}
                  onChangeText={(text) => setNewProperty({ ...newProperty, purchasePrice: text })}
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
                  placeholder="Güncel Değer (₺)"
                  value={newProperty.currentValue}
                  onChangeText={(text) => setNewProperty({ ...newProperty, currentValue: text })}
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
                  placeholder="Alan (m²)"
                  value={newProperty.area}
                  onChangeText={(text) => setNewProperty({ ...newProperty, area: text })}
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
                  placeholder="Oda Sayısı (örn: 2+1)"
                  value={newProperty.rooms}
                  onChangeText={(text) => setNewProperty({ ...newProperty, rooms: text })}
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
                  placeholder="Aylık Kira (₺)"
                  value={newProperty.monthlyRent}
                  onChangeText={(text) => setNewProperty({ ...newProperty, monthlyRent: text })}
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

            {modalType === 'addExpense' && (
              <View style={{ gap: 16 }}>
                <View style={{ gap: 8 }}>
                  <Text style={{ color: themed.textPrimary, fontWeight: '600' }}>Emlak Seç</Text>
                  {properties.map((property) => (
                    <TouchableOpacity
                      key={property.id}
                      onPress={() => setNewExpense({ ...newExpense, propertyId: property.id })}
                      style={{
                        padding: 12,
                        borderRadius: 8,
                        backgroundColor: newExpense.propertyId === property.id ? themed.primary : themed.background,
                        borderWidth: 1,
                        borderColor: themed.border
                      }}
                    >
                      <Text style={{ 
                        color: newExpense.propertyId === property.id ? '#000' : themed.textPrimary,
                        fontWeight: '600'
                      }}>
                        {property.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                
                <TextInput
                  placeholder="Açıklama"
                  value={newExpense.description}
                  onChangeText={(text) => setNewExpense({ ...newExpense, description: text })}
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
                  placeholder="Tutar (₺)"
                  value={newExpense.amount}
                  onChangeText={(text) => setNewExpense({ ...newExpense, amount: text })}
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
                  placeholder="Satıcı/Firma (opsiyonel)"
                  value={newExpense.vendor}
                  onChangeText={(text) => setNewExpense({ ...newExpense, vendor: text })}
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

            {modalType === 'addIncome' && (
              <View style={{ gap: 16 }}>
                <View style={{ gap: 8 }}>
                  <Text style={{ color: themed.textPrimary, fontWeight: '600' }}>Emlak Seç</Text>
                  {properties.filter(p => p.status === 'rented').map((property) => (
                    <TouchableOpacity
                      key={property.id}
                      onPress={() => setNewIncome({ ...newIncome, propertyId: property.id })}
                      style={{
                        padding: 12,
                        borderRadius: 8,
                        backgroundColor: newIncome.propertyId === property.id ? themed.primary : themed.background,
                        borderWidth: 1,
                        borderColor: themed.border
                      }}
                    >
                      <Text style={{ 
                        color: newIncome.propertyId === property.id ? '#000' : themed.textPrimary,
                        fontWeight: '600'
                      }}>
                        {property.name} - {formatPrice(property.monthlyRent)}/ay
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                
                <TextInput
                  placeholder="Kira Tutarı (₺)"
                  value={newIncome.amount}
                  onChangeText={(text) => setNewIncome({ ...newIncome, amount: text })}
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
                
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <TextInput
                    placeholder="Ay"
                    value={newIncome.month.toString()}
                    onChangeText={(text) => setNewIncome({ ...newIncome, month: parseInt(text) || 1 })}
                    keyboardType="numeric"
                    style={{
                      flex: 1,
                      backgroundColor: themed.background,
                      borderWidth: 1,
                      borderColor: themed.border,
                      borderRadius: 8,
                      padding: 12,
                      color: themed.textPrimary
                    }}
                  />
                  <TextInput
                    placeholder="Yıl"
                    value={newIncome.year.toString()}
                    onChangeText={(text) => setNewIncome({ ...newIncome, year: parseInt(text) || new Date().getFullYear() })}
                    keyboardType="numeric"
                    style={{
                      flex: 1,
                      backgroundColor: themed.background,
                      borderWidth: 1,
                      borderColor: themed.border,
                      borderRadius: 8,
                      padding: 12,
                      color: themed.textPrimary
                    }}
                  />
                </View>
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
                if (modalType === 'addProperty') handleAddProperty();
                if (modalType === 'addExpense') handleAddExpense();
                if (modalType === 'addIncome') handleAddIncome();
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
          {activeTab === 'portfolio' && renderPortfolio()}
          {activeTab === 'income' && renderIncome()}
          {activeTab === 'expenses' && renderExpenses()}
          {activeTab === 'tenants' && renderTenants()}
          {activeTab === 'reports' && renderReports()}
        </View>
      </ScrollView>

      {renderModal()}
    </View>
  );
}
