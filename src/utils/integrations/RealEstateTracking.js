// Emlak Takibi Utility
// Gayrimenkul portföyü, kira takibi, değer analizi, masraf yönetimi

class RealEstateTracking {
  constructor() {
    this.properties = [];
    this.rentalIncomes = [];
    this.expenses = [];
    this.valuations = [];
    this.tenants = [];
    this.contracts = [];
  }

  // Emlak ekleme
  addProperty(propertyData) {
    const property = {
      id: Date.now().toString(),
      name: propertyData.name,
      type: propertyData.type, // 'apartment', 'house', 'commercial', 'land'
      address: propertyData.address,
      purchasePrice: propertyData.purchasePrice,
      currentValue: propertyData.currentValue || propertyData.purchasePrice,
      purchaseDate: propertyData.purchaseDate,
      area: propertyData.area, // m²
      rooms: propertyData.rooms,
      status: propertyData.status, // 'owner_occupied', 'rented', 'vacant'
      monthlyRent: propertyData.monthlyRent || 0,
      expenses: [],
      documents: [],
      photos: [],
      notes: propertyData.notes || '',
      createdAt: new Date().toISOString()
    };

    this.properties.push(property);
    return { success: true, data: property };
  }

  // Emlak güncelleme
  updateProperty(propertyId, updateData) {
    const index = this.properties.findIndex(p => p.id === propertyId);
    if (index === -1) {
      return { success: false, message: 'Emlak bulunamadı' };
    }

    this.properties[index] = { ...this.properties[index], ...updateData };
    return { success: true, data: this.properties[index] };
  }

  // Emlak silme
  removeProperty(propertyId) {
    const index = this.properties.findIndex(p => p.id === propertyId);
    if (index === -1) {
      return { success: false, message: 'Emlak bulunamadı' };
    }

    this.properties.splice(index, 1);
    return { success: true, message: 'Emlak kaldırıldı' };
  }

  // Kira geliri ekleme
  addRentalIncome(incomeData) {
    const income = {
      id: Date.now().toString(),
      propertyId: incomeData.propertyId,
      tenantId: incomeData.tenantId,
      amount: incomeData.amount,
      date: incomeData.date || new Date().toISOString(),
      month: incomeData.month,
      year: incomeData.year,
      isPaid: incomeData.isPaid || false,
      paymentDate: incomeData.paymentDate,
      notes: incomeData.notes || ''
    };

    this.rentalIncomes.push(income);
    return { success: true, data: income };
  }

  // Masraf ekleme
  addExpense(expenseData) {
    const expense = {
      id: Date.now().toString(),
      propertyId: expenseData.propertyId,
      category: expenseData.category, // 'maintenance', 'tax', 'insurance', 'management', 'utility', 'other'
      description: expenseData.description,
      amount: expenseData.amount,
      date: expenseData.date || new Date().toISOString(),
      vendor: expenseData.vendor || '',
      receipt: expenseData.receipt || '',
      isRecurring: expenseData.isRecurring || false,
      recurringPeriod: expenseData.recurringPeriod, // 'monthly', 'quarterly', 'yearly'
      notes: expenseData.notes || ''
    };

    this.expenses.push(expense);
    return { success: true, data: expense };
  }

  // Kiracı ekleme
  addTenant(tenantData) {
    const tenant = {
      id: Date.now().toString(),
      propertyId: tenantData.propertyId,
      name: tenantData.name,
      phone: tenantData.phone,
      email: tenantData.email,
      moveInDate: tenantData.moveInDate,
      moveOutDate: tenantData.moveOutDate,
      depositAmount: tenantData.depositAmount || 0,
      monthlyRent: tenantData.monthlyRent,
      leaseStartDate: tenantData.leaseStartDate,
      leaseEndDate: tenantData.leaseEndDate,
      isActive: tenantData.isActive !== false,
      notes: tenantData.notes || ''
    };

    this.tenants.push(tenant);
    return { success: true, data: tenant };
  }

  // Değerleme ekleme
  addValuation(valuationData) {
    const valuation = {
      id: Date.now().toString(),
      propertyId: valuationData.propertyId,
      value: valuationData.value,
      date: valuationData.date || new Date().toISOString(),
      source: valuationData.source, // 'professional', 'online', 'market_comparison'
      notes: valuationData.notes || ''
    };

    this.valuations.push(valuation);
    
    // Emlak değerini güncelle
    const property = this.properties.find(p => p.id === valuationData.propertyId);
    if (property) {
      property.currentValue = valuationData.value;
    }

    return { success: true, data: valuation };
  }

  // Emlak performans analizi
  getPropertyPerformance(propertyId) {
    const property = this.properties.find(p => p.id === propertyId);
    if (!property) {
      return { success: false, message: 'Emlak bulunamadı' };
    }

    const propertyIncomes = this.rentalIncomes.filter(i => i.propertyId === propertyId);
    const propertyExpenses = this.expenses.filter(e => e.propertyId === propertyId);
    
    const totalIncome = propertyIncomes.reduce((sum, income) => sum + income.amount, 0);
    const totalExpenses = propertyExpenses.reduce((sum, expense) => sum + expense.amount, 0);
    const netIncome = totalIncome - totalExpenses;
    
    const appreciation = property.currentValue - property.purchasePrice;
    const appreciationPercent = property.purchasePrice > 0 ? 
      (appreciation / property.purchasePrice) * 100 : 0;
    
    const totalReturn = netIncome + appreciation;
    const totalReturnPercent = property.purchasePrice > 0 ? 
      (totalReturn / property.purchasePrice) * 100 : 0;

    const yearlyGrossYield = property.monthlyRent > 0 ? 
      ((property.monthlyRent * 12) / property.currentValue) * 100 : 0;
    
    const yearlyNetYield = property.monthlyRent > 0 ? 
      (((property.monthlyRent * 12) - (totalExpenses / (propertyIncomes.length > 0 ? 
        (new Date() - new Date(Math.min(...propertyIncomes.map(i => new Date(i.date))))) / (365 * 24 * 60 * 60 * 1000) : 1))) 
        / property.currentValue) * 100 : 0;

    return {
      success: true,
      data: {
        property,
        totalIncome,
        totalExpenses,
        netIncome,
        appreciation,
        appreciationPercent,
        totalReturn,
        totalReturnPercent,
        yearlyGrossYield,
        yearlyNetYield,
        occupancyRate: this.calculateOccupancyRate(propertyId)
      }
    };
  }

  // Doluluk oranı hesaplama
  calculateOccupancyRate(propertyId) {
    const property = this.properties.find(p => p.id === propertyId);
    if (!property || property.status === 'owner_occupied') return 100;
    
    const propertyTenants = this.tenants.filter(t => t.propertyId === propertyId);
    const activeTenants = propertyTenants.filter(t => t.isActive);
    
    return activeTenants.length > 0 ? 100 : 0;
  }

  // Portföy özeti
  getPortfolioSummary() {
    const totalValue = this.properties.reduce((sum, property) => sum + property.currentValue, 0);
    const totalPurchasePrice = this.properties.reduce((sum, property) => sum + property.purchasePrice, 0);
    const totalAppreciation = totalValue - totalPurchasePrice;
    
    const totalMonthlyRent = this.properties
      .filter(p => p.status === 'rented')
      .reduce((sum, property) => sum + property.monthlyRent, 0);
    
    const totalYearlyIncome = this.rentalIncomes
      .filter(i => new Date(i.date).getFullYear() === new Date().getFullYear())
      .reduce((sum, income) => sum + income.amount, 0);
    
    const totalYearlyExpenses = this.expenses
      .filter(e => new Date(e.date).getFullYear() === new Date().getFullYear())
      .reduce((sum, expense) => sum + expense.amount, 0);

    const averageOccupancyRate = this.properties.length > 0 ? 
      this.properties.reduce((sum, property) => sum + this.calculateOccupancyRate(property.id), 0) / this.properties.length : 0;

    return {
      propertyCount: this.properties.length,
      totalValue,
      totalPurchasePrice,
      totalAppreciation,
      appreciationPercent: totalPurchasePrice > 0 ? (totalAppreciation / totalPurchasePrice) * 100 : 0,
      totalMonthlyRent,
      totalYearlyIncome,
      totalYearlyExpenses,
      netYearlyIncome: totalYearlyIncome - totalYearlyExpenses,
      averageOccupancyRate,
      propertiesByStatus: {
        ownerOccupied: this.properties.filter(p => p.status === 'owner_occupied').length,
        rented: this.properties.filter(p => p.status === 'rented').length,
        vacant: this.properties.filter(p => p.status === 'vacant').length
      },
      propertiesByType: {
        apartment: this.properties.filter(p => p.type === 'apartment').length,
        house: this.properties.filter(p => p.type === 'house').length,
        commercial: this.properties.filter(p => p.type === 'commercial').length,
        land: this.properties.filter(p => p.type === 'land').length
      }
    };
  }

  // Aylık rapor
  getMonthlyReport(year, month) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const monthlyIncomes = this.rentalIncomes.filter(income => {
      const incomeDate = new Date(income.date);
      return incomeDate >= startDate && incomeDate <= endDate;
    });

    const monthlyExpenses = this.expenses.filter(expense => {
      const expenseDate = new Date(expense.date);
      return expenseDate >= startDate && expenseDate <= endDate;
    });

    const totalIncome = monthlyIncomes.reduce((sum, income) => sum + income.amount, 0);
    const totalExpenses = monthlyExpenses.reduce((sum, expense) => sum + expense.amount, 0);

    return {
      year,
      month,
      totalIncome,
      totalExpenses,
      netIncome: totalIncome - totalExpenses,
      incomes: monthlyIncomes,
      expenses: monthlyExpenses,
      expensesByCategory: this.groupExpensesByCategory(monthlyExpenses)
    };
  }

  // Masrafları kategoriye göre gruplama
  groupExpensesByCategory(expenses) {
    const categories = {};
    expenses.forEach(expense => {
      if (!categories[expense.category]) {
        categories[expense.category] = 0;
      }
      categories[expense.category] += expense.amount;
    });
    return categories;
  }

  // Yaklaşan ödemeler
  getUpcomingPayments() {
    const today = new Date();
    const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, today.getDate());

    const upcomingRents = this.properties
      .filter(p => p.status === 'rented')
      .map(property => ({
        type: 'rent',
        propertyId: property.id,
        propertyName: property.name,
        amount: property.monthlyRent,
        dueDate: new Date(today.getFullYear(), today.getMonth(), 1),
        tenant: this.tenants.find(t => t.propertyId === property.id && t.isActive)
      }));

    const recurringExpenses = this.expenses
      .filter(e => e.isRecurring)
      .map(expense => ({
        type: 'expense',
        propertyId: expense.propertyId,
        propertyName: this.properties.find(p => p.id === expense.propertyId)?.name,
        amount: expense.amount,
        description: expense.description,
        category: expense.category,
        dueDate: this.calculateNextDueDate(expense)
      }))
      .filter(payment => payment.dueDate <= nextMonth);

    return [...upcomingRents, ...recurringExpenses].sort((a, b) => a.dueDate - b.dueDate);
  }

  // Sonraki vade tarihi hesaplama
  calculateNextDueDate(expense) {
    const lastDate = new Date(expense.date);
    const today = new Date();

    switch (expense.recurringPeriod) {
      case 'monthly':
        return new Date(today.getFullYear(), today.getMonth(), lastDate.getDate());
      case 'quarterly':
        return new Date(today.getFullYear(), today.getMonth() + 3, lastDate.getDate());
      case 'yearly':
        return new Date(today.getFullYear() + 1, lastDate.getMonth(), lastDate.getDate());
      default:
        return today;
    }
  }

  // Mock data
  getMockProperties() {
    return [
      {
        id: '1',
        name: 'Beşiktaş Dairesi',
        type: 'apartment',
        address: 'Beşiktaş, İstanbul',
        purchasePrice: 850000,
        currentValue: 1200000,
        monthlyRent: 8500,
        area: 85,
        rooms: '2+1',
        status: 'rented'
      },
      {
        id: '2',
        name: 'Kadıköy Ofisi',
        type: 'commercial',
        address: 'Kadıköy, İstanbul',
        purchasePrice: 650000,
        currentValue: 750000,
        monthlyRent: 5200,
        area: 65,
        rooms: '1+1',
        status: 'rented'
      },
      {
        id: '3',
        name: 'Çekmece Villası',
        type: 'house',
        address: 'Büyükçekmece, İstanbul',
        purchasePrice: 1200000,
        currentValue: 1350000,
        monthlyRent: 0,
        area: 250,
        rooms: '4+2',
        status: 'owner_occupied'
      }
    ];
  }
}

export default new RealEstateTracking();
