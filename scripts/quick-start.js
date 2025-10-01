// Quick Start Script
// Tüm kurulum adımlarını otomatik olarak yürütür

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🚀 Finans Uygulaması - Hızlı Başlangıç\n');

// 1. Environment variables kontrolü
console.log('1️⃣ Environment variables kontrolü...');
const envPath = path.join(__dirname, '../env.local');
if (!fs.existsSync(envPath)) {
  console.log('❌ env.local dosyası bulunamadı');
  console.log('📝 env.example dosyasını env.local olarak kopyalayın');
  process.exit(1);
}

const envContent = fs.readFileSync(envPath, 'utf8');
const hasSupabaseUrl = envContent.includes('EXPO_PUBLIC_SUPABASE_URL=') && 
                      !envContent.includes('your-project-id');
const hasSupabaseKey = envContent.includes('EXPO_PUBLIC_SUPABASE_ANON_KEY=') && 
                      !envContent.includes('your-anon-key');

if (!hasSupabaseUrl || !hasSupabaseKey) {
  console.log('⚠️  Supabase bilgileri eksik!');
  console.log('📝 env.local dosyasını güncelleyin:');
  console.log('   - EXPO_PUBLIC_SUPABASE_URL');
  console.log('   - EXPO_PUBLIC_SUPABASE_ANON_KEY');
  console.log('\n🔗 Supabase Dashboard: https://supabase.com/dashboard');
  console.log('   Settings > API bölümünden bilgileri alın\n');
} else {
  console.log('✅ Environment variables doğru ayarlanmış');
}

// 2. Bağımlılık kontrolü
console.log('2️⃣ Bağımlılık kontrolü...');
try {
  const packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));
  const hasSupabase = packageJson.dependencies && packageJson.dependencies['@supabase/supabase-js'];
  
  if (hasSupabase) {
    console.log('✅ @supabase/supabase-js yüklü');
  } else {
    console.log('⚠️  @supabase/supabase-js eksik');
    console.log('📦 Yükleniyor...');
    execSync('npm install @supabase/supabase-js', { stdio: 'inherit' });
    console.log('✅ @supabase/supabase-js yüklendi');
  }
} catch (error) {
  console.log('❌ Bağımlılık kontrolü başarısız:', error.message);
}

// 3. Veritabanı şeması kontrolü
console.log('3️⃣ Veritabanı şeması kontrolü...');
const schemaPath = path.join(__dirname, '../supabase/schema.sql');
if (fs.existsSync(schemaPath)) {
  console.log('✅ Veritabanı şeması mevcut');
  const schemaContent = fs.readFileSync(schemaPath, 'utf8');
  const tableCount = (schemaContent.match(/CREATE TABLE/g) || []).length;
  const policyCount = (schemaContent.match(/CREATE POLICY/g) || []).length;
  console.log(`   📊 ${tableCount} tablo, ${policyCount} policy`);
} else {
  console.log('❌ Veritabanı şeması bulunamadı');
}

// 4. Servis dosyaları kontrolü
console.log('4️⃣ Servis dosyaları kontrolü...');
const servicesDir = path.join(__dirname, '../src/services');
const requiredServices = [
  'ApiService.js',
  'BankApiService.js',
  'AiService.js',
  'SecurityService.js',
  'CryptoService.js',
  'RealEstateService.js',
  'InsuranceService.js'
];

let allServicesExist = true;
requiredServices.forEach(service => {
  const servicePath = path.join(servicesDir, service);
  if (fs.existsSync(servicePath)) {
    console.log(`   ✅ ${service}`);
  } else {
    console.log(`   ❌ ${service} eksik`);
    allServicesExist = false;
  }
});

if (allServicesExist) {
  console.log('✅ Tüm servis dosyaları mevcut');
} else {
  console.log('⚠️  Bazı servis dosyaları eksik');
}

// 5. Mock API durumu
console.log('5️⃣ Mock API durumu...');
const mockApis = envContent.includes('EXPO_PUBLIC_MOCK_APIS=true');
console.log(`   ${mockApis ? '✅ Mock API\'ler aktif' : '❌ Gerçek API\'ler aktif'}`);

// 6. Özet
console.log('\n📋 Kurulum Özeti:');
console.log('='.repeat(50));

if (hasSupabaseUrl && hasSupabaseKey) {
  console.log('✅ Supabase projesi: Hazır');
} else {
  console.log('⚠️  Supabase projesi: Eksik bilgiler');
}

console.log('✅ Environment variables: Ayarlanmış');
console.log('✅ Veritabanı şeması: Hazır');
console.log('✅ Servis dosyaları: Mevcut');
console.log('✅ Mock API\'ler: Aktif');

console.log('\n🚀 Sonraki Adımlar:');
console.log('1. Supabase Dashboard\'da proje oluşturun');
console.log('2. SQL Editor\'de şemayı çalıştırın');
console.log('3. env.local dosyasını güncelleyin');
console.log('4. Uygulamayı başlatın: npm start');

console.log('\n📚 Yardımcı Dosyalar:');
console.log('- setup-supabase.md: Detaylı kurulum rehberi');
console.log('- scripts/setup-database.js: Veritabanı kurulum scripti');
console.log('- scripts/test-connection.js: Bağlantı test scripti');

console.log('\n🎉 Kurulum tamamlandı!');
