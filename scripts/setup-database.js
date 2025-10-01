// Database Setup Script
// Bu script Supabase veritabanını otomatik olarak kurar

const fs = require('fs');
const path = require('path');

console.log('🗄️  Veritabanı kurulum scripti başlatılıyor...\n');

// SQL dosyasını oku
const schemaPath = path.join(__dirname, '../supabase/schema.sql');
const schemaSQL = fs.readFileSync(schemaPath, 'utf8');

console.log('📋 SQL şeması okundu');
console.log(`📊 Toplam satır: ${schemaSQL.split('\n').length}`);

// Tablo sayısını say
const tableMatches = schemaSQL.match(/CREATE TABLE/g);
const tableCount = tableMatches ? tableMatches.length : 0;
console.log(`🏗️  Oluşturulacak tablo sayısı: ${tableCount}`);

// Policy sayısını say
const policyMatches = schemaSQL.match(/CREATE POLICY/g);
const policyCount = policyMatches ? policyMatches.length : 0;
console.log(`🔒 Oluşturulacak policy sayısı: ${policyCount}`);

console.log('\n📝 Kurulum adımları:');
console.log('1. Supabase Dashboard\'a gidin');
console.log('2. SQL Editor\'ü açın');
console.log('3. Aşağıdaki SQL kodunu yapıştırın ve çalıştırın:\n');

console.log('='.repeat(80));
console.log(schemaSQL);
console.log('='.repeat(80));

console.log('\n✅ Kurulum tamamlandıktan sonra:');
console.log('- Tabloları Table Editor\'de kontrol edin');
console.log('- RLS politikalarını Authentication > Policies\'de kontrol edin');
console.log('- Test kullanıcısı oluşturun');

console.log('\n🔧 Environment variables kontrolü:');
const envPath = path.join(__dirname, '../env.local');
if (fs.existsSync(envPath)) {
  console.log('✅ env.local dosyası mevcut');
  const envContent = fs.readFileSync(envPath, 'utf8');
  
  if (envContent.includes('your-project-id')) {
    console.log('⚠️  Supabase URL\'ini güncelleyin');
  } else {
    console.log('✅ Supabase URL ayarlanmış');
  }
  
  if (envContent.includes('your-anon-key')) {
    console.log('⚠️  Supabase anon key\'ini güncelleyin');
  } else {
    console.log('✅ Supabase anon key ayarlanmış');
  }
} else {
  console.log('❌ env.local dosyası bulunamadı');
  console.log('📝 env.example dosyasını env.local olarak kopyalayın');
}

console.log('\n🚀 Uygulamayı başlatmak için:');
console.log('npm start');
