# Supabase Kurulum Rehberi

## 1. Supabase Projesi Oluşturma

### Adım 1: Supabase'e Kayıt Olun
1. [Supabase.com](https://supabase.com) adresine gidin
2. "Start your project" butonuna tıklayın
3. GitHub, Google veya email ile kayıt olun

### Adım 2: Yeni Proje Oluşturun
1. Dashboard'da "New Project" butonuna tıklayın
2. Proje bilgilerini doldurun:
   - **Name**: `budget-app-2024`
   - **Database Password**: Güçlü bir şifre oluşturun (kaydedin!)
   - **Region**: `Europe (West)` veya size en yakın bölge
3. "Create new project" butonuna tıklayın
4. Projenin oluşturulmasını bekleyin (2-3 dakika)

## 2. API Anahtarlarını Alın

### Adım 1: Settings'e Gidin
1. Sol menüden "Settings" > "API" seçin
2. Aşağıdaki bilgileri kopyalayın:
   - **Project URL**: `https://your-project-id.supabase.co`
   - **anon public key**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`

### Adım 2: Environment Variables'ı Güncelleyin
`env.local` dosyasını düzenleyin:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## 3. Veritabanı Şemasını Çalıştırın

### Adım 1: SQL Editor'ü Açın
1. Sol menüden "SQL Editor" seçin
2. "New query" butonuna tıklayın

### Adım 2: Şema SQL'ini Çalıştırın
1. `supabase/schema.sql` dosyasının içeriğini kopyalayın
2. SQL Editor'e yapıştırın
3. "Run" butonuna tıklayın
4. Başarılı mesajını bekleyin

### Adım 3: Tabloları Kontrol Edin
1. Sol menüden "Table Editor" seçin
2. Oluşturulan tabloları kontrol edin:
   - user_profiles
   - user_data
   - accounts
   - categories
   - transactions
   - budgets
   - goals
   - bank_connections
   - crypto_portfolio
   - real_estate
   - insurance_policies
   - insurance_claims
   - security_logs
   - user_devices
   - backups
   - family_groups
   - family_members

## 4. Authentication Ayarları

### Adım 1: Auth Settings
1. "Authentication" > "Settings" seçin
2. "Site URL" alanına `exp://192.168.1.9:8081` ekleyin
3. "Redirect URLs" alanına şunları ekleyin:
   - `exp://192.168.1.9:8081`
   - `http://localhost:8081`

### Adım 2: Email Templates (Opsiyonel)
1. "Authentication" > "Email Templates" seçin
2. Email şablonlarını özelleştirin

## 5. Row Level Security (RLS) Kontrolü

### Adım 1: RLS Durumunu Kontrol Edin
1. "Table Editor" > herhangi bir tablo seçin
2. "RLS" sütununda "Enabled" yazısını görmelisiniz

### Adım 2: Politikaları Kontrol Edin
1. "Authentication" > "Policies" seçin
2. Her tablo için politikaların oluşturulduğunu kontrol edin

## 6. Test Verisi Ekleme (Opsiyonel)

### Adım 1: Test Kullanıcısı Oluşturun
1. "Authentication" > "Users" seçin
2. "Add user" butonuna tıklayın
3. Test kullanıcısı oluşturun

### Adım 2: Test Verileri
SQL Editor'de test verileri ekleyin:

```sql
-- Test kategorileri
INSERT INTO categories (user_id, name, emoji, color, type, is_default) VALUES
('your-user-id', 'Yemek', '🍽️', '#ff6b6b', 'expense', true),
('your-user-id', 'Maaş', '💰', '#4cdf20', 'income', true);

-- Test hesabı
INSERT INTO accounts (user_id, name, type, balance, currency) VALUES
('your-user-id', 'Ana Hesap', 'checking', 10000.00, 'TRY');
```

## 7. Uygulamayı Test Etme

### Adım 1: Environment Variables'ı Yükleyin
```bash
# env.local dosyasını .env olarak kopyalayın
cp env.local .env
```

### Adım 2: Uygulamayı Başlatın
```bash
npm start
```

### Adım 3: Bağlantıyı Test Edin
1. Uygulamada "Kayıt Ol" butonuna tıklayın
2. Test email'i ile kayıt olun
3. Supabase Dashboard'da "Authentication" > "Users" bölümünde kullanıcıyı görün

## 8. Sorun Giderme

### Bağlantı Hatası
- Environment variables'ları kontrol edin
- Supabase URL ve key'lerin doğru olduğundan emin olun

### RLS Hatası
- Politikaların doğru oluşturulduğunu kontrol edin
- Kullanıcının giriş yaptığından emin olun

### SQL Hatası
- SQL syntax'ını kontrol edin
- Tabloların doğru sırada oluşturulduğundan emin olun

## 9. Production Hazırlığı

### Adım 1: Environment Variables
```env
EXPO_PUBLIC_DEV_MODE=false
EXPO_PUBLIC_MOCK_APIS=false
```

### Adım 2: API Keys
- Gerçek API anahtarlarını ekleyin
- Mock API'leri kapatın

### Adım 3: Security
- RLS politikalarını gözden geçirin
- Güvenlik ayarlarını kontrol edin

## 10. Faydalı Linkler

- [Supabase Documentation](https://supabase.com/docs)
- [React Native Supabase Guide](https://supabase.com/docs/guides/getting-started/tutorials/with-expo-react-native)
- [Row Level Security](https://supabase.com/docs/guides/auth/row-level-security)
- [API Reference](https://supabase.com/docs/reference/javascript)
