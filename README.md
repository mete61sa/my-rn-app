# Finans Uygulaması - Backend ve Entegrasyonlar

Bu uygulama, kapsamlı finans yönetimi özellikleri sunan React Native tabanlı bir mobil uygulamadır.

## 🚀 Özellikler

### Temel Özellikler
- 💰 Bütçe yönetimi
- 📝 İşlem takibi
- 📊 Raporlar ve analizler
- 🎯 Hedef belirleme
- 🏦 Hesap yönetimi

### Gelişmiş Özellikler
- 🤖 AI tabanlı finansal analiz
- 🔒 Biyometrik güvenlik
- 🏦 Banka entegrasyonları
- ₿ Kripto para takibi
- 🏠 Emlak portföy yönetimi
- 🛡️ Sigorta yönetimi
- 👥 Aile bütçesi paylaşımı

## 🛠️ Teknolojiler

### Frontend
- React Native
- Expo
- React Navigation
- Context API
- AsyncStorage

### Backend
- Supabase (PostgreSQL)
- Row Level Security (RLS)
- Real-time subscriptions
- Authentication

### Entegrasyonlar
- OpenAI API (AI analiz)
- CoinMarketCap API (Kripto)
- Bank APIs (Open Banking)
- Real Estate APIs
- Insurance APIs

## 📦 Kurulum

### Gereksinimler
- Node.js 18+
- Expo CLI
- Android Studio / Xcode
- Supabase hesabı

### Adımlar

1. **Projeyi klonlayın**
```bash
git clone <repository-url>
cd my-rn-app
```

2. **Bağımlılıkları yükleyin**
```bash
npm install
```

3. **Environment variables ayarlayın**
```bash
cp env.example .env
```

`.env` dosyasını düzenleyin:
```env
EXPO_PUBLIC_SUPABASE_URL=your-supabase-url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
EXPO_PUBLIC_OPENAI_API_KEY=your-openai-api-key
EXPO_PUBLIC_COINMARKETCAP_API_KEY=your-coinmarketcap-api-key
```

4. **Supabase veritabanını kurun**
- Supabase projesi oluşturun
- `supabase/schema.sql` dosyasını çalıştırın
- RLS politikalarını etkinleştirin

5. **Uygulamayı başlatın**
```bash
npm start
```

## 🗄️ Veritabanı Yapısı

### Ana Tablolar
- `user_profiles` - Kullanıcı profilleri
- `accounts` - Hesaplar
- `transactions` - İşlemler
- `budgets` - Bütçeler
- `goals` - Hedefler
- `categories` - Kategoriler

### Entegrasyon Tabloları
- `bank_connections` - Banka bağlantıları
- `crypto_portfolio` - Kripto portföy
- `real_estate` - Emlak portföy
- `insurance_policies` - Sigorta poliçeleri
- `insurance_claims` - Sigorta hasarları

### Güvenlik Tabloları
- `security_logs` - Güvenlik logları
- `user_devices` - Cihaz yönetimi
- `backups` - Yedeklemeler

## 🔧 Servisler

### ApiService
- Kullanıcı kimlik doğrulama
- CRUD işlemleri
- Veri senkronizasyonu

### BankApiService
- Banka bağlantıları
- İşlem senkronizasyonu
- Dosya import (CSV, OFX)

### AiService
- Finansal sağlık skoru
- Harcama tahminleri
- Bütçe önerileri
- Anomali tespiti

### SecurityService
- Biyometrik kimlik doğrulama
- 2FA (İki Faktörlü Kimlik Doğrulama)
- Şifreli yedekleme
- Cihaz yönetimi

### CryptoService
- Kripto para fiyatları
- Portföy yönetimi
- Yatırım analizi

### RealEstateService
- Emlak portföy yönetimi
- Değer tahmini
- Kira geliri hesaplama

### InsuranceService
- Sigorta poliçe yönetimi
- Hasar takibi
- Prim ödemeleri

## 🔐 Güvenlik

### Kimlik Doğrulama
- Supabase Auth
- Biyometrik giriş
- 2FA desteği

### Veri Güvenliği
- Row Level Security (RLS)
- Şifreli yedekleme
- Cihaz yönetimi
- Güvenlik logları

### API Güvenliği
- JWT token'lar
- Rate limiting
- Input validation

## 📱 Platform Desteği

### Android
- Minimum SDK 21
- Biyometrik giriş
- Push notifications

### iOS
- Minimum iOS 13
- Face ID / Touch ID
- Push notifications

## 🚀 Deployment

### Development
```bash
npm start
```

### Production Build
```bash
# Android
npx expo build:android

# iOS
npx expo build:ios
```

### APK Oluşturma
```bash
npx expo run:android --variant release
```

## 📊 API Endpoints

### Authentication
- `POST /auth/signup` - Kayıt olma
- `POST /auth/signin` - Giriş yapma
- `POST /auth/signout` - Çıkış yapma

### Transactions
- `GET /transactions` - İşlemleri listele
- `POST /transactions` - İşlem ekle
- `PUT /transactions/:id` - İşlem güncelle
- `DELETE /transactions/:id` - İşlem sil

### Budgets
- `GET /budgets` - Bütçeleri listele
- `POST /budgets` - Bütçe ekle
- `PUT /budgets/:id` - Bütçe güncelle
- `DELETE /budgets/:id` - Bütçe sil

## 🤝 Katkıda Bulunma

1. Fork yapın
2. Feature branch oluşturun (`git checkout -b feature/amazing-feature`)
3. Commit yapın (`git commit -m 'Add amazing feature'`)
4. Push yapın (`git push origin feature/amazing-feature`)
5. Pull Request oluşturun

## 📄 Lisans

Bu proje MIT lisansı altında lisanslanmıştır.

## 📞 İletişim

- Email: support@budgetapp.com
- Website: https://budgetapp.com
- Documentation: https://docs.budgetapp.com

## 🙏 Teşekkürler

- Supabase ekibine
- React Native topluluğuna
- Tüm katkıda bulunanlara
