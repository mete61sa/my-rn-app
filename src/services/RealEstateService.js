// Real Estate Service - Emlak entegrasyonları
import { supabase } from '../../supabaseConfig';

class RealEstateService {
  constructor() {
    this.isDev = process.env.EXPO_PUBLIC_DEV_MODE === 'true';
    this.mockApis = process.env.EXPO_PUBLIC_MOCK_APIS === 'true';
    this.realEstateApiKey = process.env.EXPO_PUBLIC_REAL_ESTATE_API_KEY;
  }

  // Emlak ekleme
  async addProperty(userId, propertyData) {
    if (this.mockApis) {
      return this.mockAddProperty(propertyData);
    }

    try {
      const { data: property, error } = await supabase
        .from('real_estate')
        .insert({
          user_id: userId,
          name: propertyData.name,
          address: propertyData.address,
          property_type: propertyData.type,
          purchase_price: propertyData.purchasePrice,
          current_value: propertyData.currentValue,
          area: propertyData.area,
          rooms: propertyData.rooms,
          monthly_rent: propertyData.monthlyRent,
          purchase_date: propertyData.purchaseDate
        })
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: property
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Emlak listesi getirme
  async getProperties(userId) {
    if (this.mockApis) {
      return this.mockGetProperties();
    }

    try {
      const { data: properties, error } = await supabase
        .from('real_estate')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return {
        success: true,
        data: properties || []
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Emlak güncelleme
  async updateProperty(userId, propertyId, updates) {
    if (this.mockApis) {
      return this.mockUpdateProperty(propertyId, updates);
    }

    try {
      const { data: property, error } = await supabase
        .from('real_estate')
        .update(updates)
        .eq('id', propertyId)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: property
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Emlak silme
  async removeProperty(userId, propertyId) {
    if (this.mockApis) {
      return this.mockRemoveProperty(propertyId);
    }

    try {
      const { error } = await supabase
        .from('real_estate')
        .delete()
        .eq('id', propertyId)
        .eq('user_id', userId);

      if (error) throw error;

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Emlak değer güncelleme
  async updatePropertyValue(userId, propertyId, newValue) {
    if (this.mockApis) {
      return this.mockUpdatePropertyValue(propertyId, newValue);
    }

    try {
      const { data: property, error } = await supabase
        .from('real_estate')
        .update({ current_value: newValue })
        .eq('id', propertyId)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: property
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Emlak portföy özeti
  async getPortfolioSummary(userId) {
    if (this.mockApis) {
      return this.mockGetPortfolioSummary();
    }

    try {
      const properties = await this.getProperties(userId);
      if (!properties.success) {
        throw new Error('Emlak listesi alınamadı');
      }

      const totalValue = properties.data.reduce((sum, prop) => sum + (prop.current_value || 0), 0);
      const totalInvested = properties.data.reduce((sum, prop) => sum + (prop.purchase_price || 0), 0);
      const totalProfitLoss = totalValue - totalInvested;
      const totalProfitLossPercent = totalInvested > 0 ? (totalProfitLoss / totalInvested) * 100 : 0;

      const monthlyRentalIncome = properties.data.reduce((sum, prop) => sum + (prop.monthly_rent || 0), 0);
      const annualRentalIncome = monthlyRentalIncome * 12;
      const rentalYield = totalValue > 0 ? (annualRentalIncome / totalValue) * 100 : 0;

      const propertyTypes = properties.data.reduce((acc, prop) => {
        acc[prop.property_type] = (acc[prop.property_type] || 0) + 1;
        return acc;
      }, {});

      return {
        success: true,
        data: {
          totalValue,
          totalInvested,
          totalProfitLoss,
          totalProfitLossPercent,
          monthlyRentalIncome,
          annualRentalIncome,
          rentalYield,
          propertyCount: properties.data.length,
          propertyTypes
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Emlak değer tahmini
  async estimatePropertyValue(address, propertyType, area, rooms) {
    if (this.mockApis) {
      return this.mockEstimatePropertyValue(address, propertyType, area, rooms);
    }

    try {
      // Gerçek emlak API'si kullanılacak
      const response = await fetch(
        `https://api.realestate.com/estimate?address=${encodeURIComponent(address)}&type=${propertyType}&area=${area}&rooms=${rooms}`,
        {
          headers: {
            'Authorization': `Bearer ${this.realEstateApiKey}`,
            'Accept': 'application/json'
          }
        }
      );

      if (!response.ok) {
        throw new Error('Emlak değer tahmini alınamadı');
      }

      const data = await response.json();

      return {
        success: true,
        data: {
          estimatedValue: data.estimated_value,
          valueRange: data.value_range,
          confidence: data.confidence,
          factors: data.factors
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Kira geliri hesaplama
  async calculateRentalIncome(propertyId, monthlyRent, expenses = []) {
    if (this.mockApis) {
      return this.mockCalculateRentalIncome(monthlyRent, expenses);
    }

    try {
      const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);
      const netMonthlyIncome = monthlyRent - totalExpenses;
      const netAnnualIncome = netMonthlyIncome * 12;

      return {
        success: true,
        data: {
          grossMonthlyIncome: monthlyRent,
          totalMonthlyExpenses: totalExpenses,
          netMonthlyIncome,
          netAnnualIncome,
          expenseBreakdown: expenses
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Emlak yatırım analizi
  async analyzeInvestment(propertyData) {
    if (this.mockApis) {
      return this.mockAnalyzeInvestment(propertyData);
    }

    try {
      const {
        purchasePrice,
        currentValue,
        monthlyRent,
        monthlyExpenses,
        holdingPeriod
      } = propertyData;

      const totalReturn = currentValue - purchasePrice;
      const totalReturnPercent = (totalReturn / purchasePrice) * 100;
      const annualizedReturn = Math.pow(1 + totalReturnPercent / 100, 1 / holdingPeriod) - 1;

      const netMonthlyIncome = monthlyRent - monthlyExpenses;
      const netAnnualIncome = netMonthlyIncome * 12;
      const cashOnCashReturn = (netAnnualIncome / purchasePrice) * 100;

      const capRate = (netAnnualIncome / currentValue) * 100;

      return {
        success: true,
        data: {
          totalReturn,
          totalReturnPercent,
          annualizedReturn,
          netMonthlyIncome,
          netAnnualIncome,
          cashOnCashReturn,
          capRate,
          recommendation: this.getInvestmentRecommendation(capRate, totalReturnPercent)
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Yatırım önerisi
  getInvestmentRecommendation(capRate, totalReturn) {
    if (capRate > 8 && totalReturn > 15) {
      return 'excellent';
    } else if (capRate > 6 && totalReturn > 10) {
      return 'good';
    } else if (capRate > 4 && totalReturn > 5) {
      return 'fair';
    } else {
      return 'poor';
    }
  }

  // Mock fonksiyonlar
  mockAddProperty(propertyData) {
    console.log('Mock add property:', propertyData);
    return Promise.resolve({
      success: true,
      data: {
        id: 'mock-property-id',
        name: propertyData.name,
        address: propertyData.address,
        property_type: propertyData.type,
        purchase_price: propertyData.purchasePrice,
        current_value: propertyData.currentValue,
        area: propertyData.area,
        rooms: propertyData.rooms,
        monthly_rent: propertyData.monthlyRent
      }
    });
  }

  mockGetProperties() {
    console.log('Mock get properties');
    return Promise.resolve({
      success: true,
      data: [
        {
          id: 'property-1',
          name: 'Merkez Daire',
          address: 'İstanbul, Beşiktaş',
          property_type: 'apartment',
          purchase_price: 500000,
          current_value: 650000,
          area: 120,
          rooms: '3+1',
          monthly_rent: 8000,
          purchase_date: '2020-01-15'
        },
        {
          id: 'property-2',
          name: 'Villa',
          address: 'Antalya, Kemer',
          property_type: 'house',
          purchase_price: 800000,
          current_value: 950000,
          area: 200,
          rooms: '4+2',
          monthly_rent: 12000,
          purchase_date: '2019-06-20'
        }
      ]
    });
  }

  mockUpdateProperty(propertyId, updates) {
    console.log('Mock update property:', propertyId, updates);
    return Promise.resolve({
      success: true,
      data: {
        id: propertyId,
        ...updates
      }
    });
  }

  mockRemoveProperty(propertyId) {
    console.log('Mock remove property:', propertyId);
    return Promise.resolve({ success: true });
  }

  mockUpdatePropertyValue(propertyId, newValue) {
    console.log('Mock update property value:', propertyId, newValue);
    return Promise.resolve({
      success: true,
      data: {
        id: propertyId,
        current_value: newValue
      }
    });
  }

  mockGetPortfolioSummary() {
    console.log('Mock get portfolio summary');
    return Promise.resolve({
      success: true,
      data: {
        totalValue: 1600000,
        totalInvested: 1300000,
        totalProfitLoss: 300000,
        totalProfitLossPercent: 23.08,
        monthlyRentalIncome: 20000,
        annualRentalIncome: 240000,
        rentalYield: 15.0,
        propertyCount: 2,
        propertyTypes: {
          apartment: 1,
          house: 1
        }
      }
    });
  }

  mockEstimatePropertyValue(address, propertyType, area, rooms) {
    console.log('Mock estimate property value:', address, propertyType, area, rooms);
    return Promise.resolve({
      success: true,
      data: {
        estimatedValue: 600000,
        valueRange: {
          min: 550000,
          max: 650000
        },
        confidence: 0.85,
        factors: [
          'Konum',
          'Alan',
          'Oda sayısı',
          'Piyasa koşulları'
        ]
      }
    });
  }

  mockCalculateRentalIncome(monthlyRent, expenses) {
    console.log('Mock calculate rental income:', monthlyRent, expenses);
    const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    const netMonthlyIncome = monthlyRent - totalExpenses;
    
    return Promise.resolve({
      success: true,
      data: {
        grossMonthlyIncome: monthlyRent,
        totalMonthlyExpenses: totalExpenses,
        netMonthlyIncome,
        netAnnualIncome: netMonthlyIncome * 12,
        expenseBreakdown: expenses
      }
    });
  }

  mockAnalyzeInvestment(propertyData) {
    console.log('Mock analyze investment:', propertyData);
    return Promise.resolve({
      success: true,
      data: {
        totalReturn: 150000,
        totalReturnPercent: 23.08,
        annualizedReturn: 0.08,
        netMonthlyIncome: 6000,
        netAnnualIncome: 72000,
        cashOnCashReturn: 5.54,
        capRate: 7.5,
        recommendation: 'good'
      }
    });
  }
}

export default new RealEstateService();
