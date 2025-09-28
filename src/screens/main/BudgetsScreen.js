import React, { useState, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert, PanResponder, Animated, Dimensions } from 'react-native';
import { formatAmount, convertFromTRY } from '../../utils/helpers';
import { styles } from '../../constants/styles';

export default function BudgetsScreen({ 
  themed, 
  isDark, 
  budgets, 
  goals, 
  transactions, 
  currency, 
  rates, 
  categories,
  onAddBudget,
  onUpdateBudget,
  onDeleteBudget,
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal,
  onOpenMenu
}) {
  const [showAddBudget, setShowAddBudget] = useState(false);
  const [showAddGoal, setShowAddGoal] = useState(false);
  
  // Pan responder for swipe gesture
  const pan = useRef(new Animated.Value(0)).current;
  
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: (evt, gestureState) => {
        const { pageX } = evt.nativeEvent;
        const screenWidth = Dimensions.get('window').width;
        // Respond to touches from left edge (50px)
        return pageX < 50;
      },
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        const { pageX } = evt.nativeEvent;
        const screenWidth = Dimensions.get('window').width;
        const isLeftEdge = pageX < 50;
        
        // Left to right swipe from left edge
        if (isLeftEdge && gestureState.dx > 20 && gestureState.dx > Math.abs(gestureState.dy)) {
          return true;
        }
        return false;
      },
      onPanResponderGrant: () => {
        console.log('Pan responder granted');
        pan.setOffset(pan._value);
      },
      onPanResponderMove: (evt, gestureState) => {
        const { pageX } = evt.nativeEvent;
        const screenWidth = Dimensions.get('window').width;
        const isLeftEdge = pageX < 50;
        
        if (isLeftEdge && gestureState.dx > 0) {
          // Left to right swipe
          pan.setValue(gestureState.dx);
        }
      },
      onPanResponderRelease: (evt, gestureState) => {
        console.log('Pan responder release, dx:', gestureState.dx);
        pan.flattenOffset();
        
        const { pageX } = evt.nativeEvent;
        const screenWidth = Dimensions.get('window').width;
        const isLeftEdge = pageX < 50;
        
        if (isLeftEdge && gestureState.dx > 30) {
          console.log('Opening side menu (left to right)');
          onOpenMenu();
        }
        
        Animated.spring(pan, {
          toValue: 0,
          useNativeDriver: false,
        }).start();
      },
    })
  ).current;
  
  // Bütçe form state'leri
  const [budgetTitle, setBudgetTitle] = useState('');
  const [budgetLimit, setBudgetLimit] = useState('');
  const [budgetCategory, setBudgetCategory] = useState(categories?.[0]?.name || 'Diğer');
  const [budgetType, setBudgetType] = useState('envelope');
  
  // Hedef form state'leri
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalMonths, setGoalMonths] = useState('');

  // Kategori ikonunu getir
  const getCategoryIcon = (categoryId) => {
    const category = categories.find(c => c.id === categoryId);
    return category ? category.icon : '📁';
  };

  // Bütçe harcamalarını hesapla
  const calculateBudgetSpending = (budget) => {
    if (!budget || !transactions) return 0;
    
    const monthKey = new Date().toISOString().slice(0, 7);
    const spent = transactions
      .filter(t => 
        t && 
        t.type === 'Gider' && 
        t.category === budget.categoryId && 
        (t.date || '').slice(0, 7) === monthKey
      )
      .reduce((sum, t) => {
        const amount = parseFloat(t.amountTRY) || 0;
        return sum + amount;
      }, 0);
    
    return spent || 0;
  };

  // Hedef ilerlemesini hesapla
  const calculateGoalProgress = (goal) => {
    if (!goal || !transactions || !goal.targetTRY) return 0;
    
    const saved = transactions
      .filter(t => 
        t && 
        t.type === 'Gelir' && 
        t.description?.includes(goal.title)
      )
      .reduce((sum, t) => {
        const amount = parseFloat(t.amountTRY) || 0;
        return sum + amount;
      }, 0);
    
    const target = parseFloat(goal.targetTRY) || 1;
    return Math.min((saved / target) * 100, 100);
  };

  const handleAddBudget = () => {
    if (!budgetTitle.trim() || !budgetLimit.trim()) return;
    
    const limitTRY = parseFloat(budgetLimit);
    if (isNaN(limitTRY)) return;

    onAddBudget({
      title: budgetTitle.trim(),
      limitTRY,
      categoryId: budgetCategory,
      type: budgetType,
      rollover: false,
    });

    // Formu temizle
    setBudgetTitle('');
    setBudgetLimit('');
    setShowAddBudget(false);
  };

  const handleAddGoal = () => {
    if (!goalTitle.trim() || !goalTarget.trim() || !goalMonths.trim()) return;
    
    const targetTRY = parseFloat(goalTarget);
    const months = parseInt(goalMonths);
    if (isNaN(targetTRY) || isNaN(months)) return;

    onAddGoal({
      title: goalTitle.trim(),
      targetTRY,
      months,
    });

    // Formu temizle
    setGoalTitle('');
    setGoalTarget('');
    setGoalMonths('');
    setShowAddGoal(false);
  };

  const handleDeleteBudget = (budgetId) => {
    Alert.alert(
      'Bütçeyi Sil',
      'Bu bütçeyi silmek istediğinizden emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        { 
          text: 'Sil', 
          style: 'destructive',
          onPress: () => onDeleteBudget(budgetId)
        }
      ]
    );
  };

  const handleDeleteGoal = (goalId) => {
    Alert.alert(
      'Hedefi Sil',
      'Bu hedefi silmek istediğinizden emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        { 
          text: 'Sil', 
          style: 'destructive',
          onPress: () => onDeleteGoal(goalId)
        }
      ]
    );
  };

  return (
    <ScrollView 
      contentContainerStyle={styles.scrollContent} 
      showsVerticalScrollIndicator={true}
      style={{ backgroundColor: themed.background }}
      horizontal={false}
      pagingEnabled={false}
      scrollEventThrottle={16}
      onScroll={(event) => {
        const offsetY = event.nativeEvent.contentOffset.y;
        console.log('Budgets screen scroll offset:', offsetY);
      }}
      showsHorizontalScrollIndicator={false}
      bounces={true}
      alwaysBounceVertical={true}
      {...panResponder.panHandlers}
    >
      {/* Bütçeler */}
      <View style={[styles.section, { backgroundColor: themed.surface, padding: 16, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: themed.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ fontSize: 24, marginRight: 8, color: themed.textPrimary }}>💰</Text>
            <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Bütçeler</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {/* Menü Butonu */}
            <TouchableOpacity
              onPress={onOpenMenu}
              style={{
                backgroundColor: themed.primary,
                borderRadius: 20,
                padding: 8,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.2,
                shadowRadius: 4,
                elevation: 3
              }}
            >
              <Text style={{ fontSize: 18, color: '#000', fontWeight: 'bold' }}>☰</Text>
            </TouchableOpacity>
            
            {/* Bütçe Ekleme Butonu */}
            <TouchableOpacity
              onPress={() => setShowAddBudget(!showAddBudget)}
              style={[styles.primaryBtn, { backgroundColor: themed.primary, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' }]}
            >
              <Text style={{ fontSize: 16, marginRight: 4, color: '#000' }}>➕</Text>
              <Text style={styles.primaryBtnText}>Bütçe</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Bütçe Ekleme Formu */}
        {showAddBudget && (
          <View style={{ gap: 12, marginBottom: 16, padding: 16, backgroundColor: isDark ? 'rgba(76,223,32,0.1)' : 'rgba(76,223,32,0.05)', borderRadius: 12 }}>
            <TextInput
              style={[styles.input, { color: themed.textPrimary }]}
              value={budgetTitle}
              onChangeText={setBudgetTitle}
              placeholder="Bütçe adı"
              placeholderTextColor={themed.textSecondary}
            />
            
            <TextInput
              style={[styles.input, { color: themed.textPrimary }]}
              value={budgetLimit}
              onChangeText={setBudgetLimit}
              placeholder="Limit (TL)"
              placeholderTextColor={themed.textSecondary}
              keyboardType="numeric"
            />

            {/* Kategori Seçimi */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {categories?.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => setBudgetCategory(cat.name)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: themed.border,
                    backgroundColor: budgetCategory === cat.name ? themed.primary : 'transparent',
                  }}
                >
                  <Text style={{ color: budgetCategory === cat.name ? '#000' : themed.textPrimary, fontSize: 12 }}>
                    {cat.emoji} {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Tip Seçimi */}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {['envelope', 'category'].map((type) => (
                <TouchableOpacity
                  key={type}
                  onPress={() => setBudgetType(type)}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: themed.border,
                    backgroundColor: budgetType === type ? themed.primary : 'transparent',
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: budgetType === type ? '#000' : themed.textPrimary, fontWeight: '700', fontSize: 12 }}>
                    {type === 'envelope' ? 'Zarf' : 'Kategori'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                onPress={handleAddBudget}
                style={[styles.primaryBtn, { backgroundColor: themed.primary, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }]}
              >
                <Text style={{ fontSize: 16, marginRight: 4, color: '#000' }}>✅</Text>
                <Text style={styles.primaryBtnText}>Ekle</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowAddBudget(false)}
                style={[styles.primaryBtn, { backgroundColor: themed.textSecondary, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }]}
              >
                <Text style={{ fontSize: 16, marginRight: 4, color: '#fff' }}>❌</Text>
                <Text style={[styles.primaryBtnText, { color: '#fff' }]}>İptal</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Bütçe Listesi */}
        <View style={{ gap: 12, marginTop: 16 }}>
          {budgets?.map((budget) => {
            const spent = calculateBudgetSpending(budget);
            const percentage = (spent / budget.limitTRY) * 100;
            const isOverBudget = spent > budget.limitTRY;
            
            return (
              <View key={budget.id} style={[styles.cardRow, { 
                borderColor: isOverBudget ? '#ff6b6b' : themed.border,
                backgroundColor: themed.background,
                padding: 16,
                borderRadius: 12,
                marginBottom: 8
              }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <View style={{
                    width: 50,
                    height: 50,
                    borderRadius: 25,
                    backgroundColor: isOverBudget ? 'rgba(255,107,107,0.2)' : 'rgba(76,223,32,0.2)',
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginRight: 16
                  }}>
                    <Text style={{ fontSize: 24, color: themed.textPrimary }}>
                      {budget.type === 'envelope' ? '📮' : getCategoryIcon(budget.categoryId)}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>{budget.title}</Text>
                    <Text style={{ color: themed.textSecondary, fontSize: 14, marginTop: 4 }}>
                      {formatAmount(convertFromTRY(spent, currency, rates), currency)} / {formatAmount(convertFromTRY(budget.limitTRY, currency, rates), currency)}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => handleDeleteBudget(budget.id)}
                  style={{ padding: 8 }}
                >
                  <Text style={{ color: '#ff6b6b', fontWeight: '700', fontSize: 18 }}>🗑️</Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      </View>

      {/* Hedefler */}
      <View style={[styles.section, { backgroundColor: themed.surface, padding: 16, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: themed.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ fontSize: 24, marginRight: 8, color: themed.textPrimary }}>🎯</Text>
            <Text style={[styles.sectionTitle, { color: themed.textPrimary }]}>Hedefler</Text>
          </View>
          <TouchableOpacity
            onPress={() => setShowAddGoal(!showAddGoal)}
            style={[styles.primaryBtn, { backgroundColor: themed.primary, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' }]}
          >
            <Text style={{ fontSize: 16, marginRight: 4, color: '#000' }}>➕</Text>
            <Text style={styles.primaryBtnText}>Hedef</Text>
          </TouchableOpacity>
        </View>

        {/* Hedef Ekleme Formu */}
        {showAddGoal && (
          <View style={{ gap: 12, marginBottom: 16, padding: 16, backgroundColor: isDark ? 'rgba(76,223,32,0.1)' : 'rgba(76,223,32,0.05)', borderRadius: 12 }}>
            <TextInput
              style={[styles.input, { color: themed.textPrimary }]}
              value={goalTitle}
              onChangeText={setGoalTitle}
              placeholder="Hedef adı"
              placeholderTextColor={themed.textSecondary}
            />
            
            <TextInput
              style={[styles.input, { color: themed.textPrimary }]}
              value={goalTarget}
              onChangeText={setGoalTarget}
              placeholder="Hedef tutar (TL)"
              placeholderTextColor={themed.textSecondary}
              keyboardType="numeric"
            />

            <TextInput
              style={[styles.input, { color: themed.textPrimary }]}
              value={goalMonths}
              onChangeText={setGoalMonths}
              placeholder="Kaç ay içinde"
              placeholderTextColor={themed.textSecondary}
              keyboardType="numeric"
            />

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                onPress={handleAddGoal}
                style={[styles.primaryBtn, { backgroundColor: themed.primary, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }]}
              >
                <Text style={{ fontSize: 16, marginRight: 4, color: '#000' }}>✅</Text>
                <Text style={styles.primaryBtnText}>Ekle</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowAddGoal(false)}
                style={[styles.primaryBtn, { backgroundColor: themed.textSecondary, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }]}
              >
                <Text style={{ fontSize: 16, marginRight: 4, color: '#fff' }}>❌</Text>
                <Text style={[styles.primaryBtnText, { color: '#fff' }]}>İptal</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Hedef Listesi */}
        <View style={{ gap: 12, marginTop: 16 }}>
          {goals?.map((goal) => {
            const progress = calculateGoalProgress(goal);
            
            return (
              <View key={goal.id} style={[styles.cardRow, { 
                borderColor: themed.border,
                backgroundColor: themed.background,
                padding: 16,
                borderRadius: 12,
                marginBottom: 8
              }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <View style={{
                    width: 50,
                    height: 50,
                    borderRadius: 25,
                    backgroundColor: 'rgba(76,223,32,0.2)',
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginRight: 16
                  }}>
                    <Text style={{ fontSize: 24, color: themed.textPrimary }}>🎯</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.cardTitle, { color: themed.textPrimary }]}>{goal.title}</Text>
                    <Text style={{ color: themed.textSecondary, fontSize: 14, marginTop: 4 }}>
                      {formatAmount(convertFromTRY(goal.targetTRY, currency, rates), currency)} • {goal.months} ay
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => handleDeleteGoal(goal.id)}
                  style={{ padding: 8 }}
                >
                  <Text style={{ color: '#ff6b6b', fontWeight: '700', fontSize: 18 }}>🗑️</Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}
