// Run Database Schema Script
// Veritabanı şemasını çalıştırmak için rehber

const fs = require('fs');
const path = require('path');

console.log('🗄️  Veritabanı Şeması Kurulum Rehberi\n');

// SQL dosyasını oku
const schemaPath = path.join(__dirname, '../supabase/schema.sql');
if (!fs.existsSync(schemaPath)) {
  console.log('❌ supabase/schema.sql dosyası bulunamadı');
  process.exit(1);
}

const schemaSQL = fs.readFileSync(schemaPath, 'utf8');

console.log('📋 Şema Bilgileri:');
const tableCount = (schemaSQL.match(/CREATE TABLE/g) || []).length;
const policyCount = (schemaSQL.match(/CREATE POLICY/g) || []).length;
console.log(`📊 ${tableCount} tablo oluşturulacak`);
console.log(`🔒 ${policyCount} policy oluşturulacak`);

console.log('\n📝 Kurulum Adımları:');
console.log('1. Supabase Dashboard\'a gidin');
console.log('   🔗 https://supabase.com/dashboard/project/wptqjyycowpxvofzkvbs');
console.log('');
console.log('2. Sol menüden "SQL Editor" seçin');
console.log('');
console.log('3. "New query" butonuna tıklayın');
console.log('');
console.log('4. Aşağıdaki SQL kodunu yapıştırın:');
console.log('');
console.log('='.repeat(80));
console.log(schemaSQL);
console.log('='.repeat(80));
console.log('');
console.log('5. "Run" butonuna tıklayın');
console.log('');
console.log('6. Başarılı mesajını bekleyin');

console.log('\n✅ Kurulum Sonrası Kontroller:');
console.log('- Sol menüden "Table Editor" seçin');
console.log('- Oluşturulan tabloları kontrol edin:');
console.log('  • user_profiles');
console.log('  • user_data');
console.log('  • accounts');
console.log('  • categories');
console.log('  • transactions');
console.log('  • budgets');
console.log('  • goals');

console.log('\n🔒 RLS Politikaları:');
console.log('- Sol menüden "Authentication" > "Policies" seçin');
console.log('- Her tablo için politikaların oluşturulduğunu kontrol edin');

console.log('\n🧪 Test:');
console.log('node scripts/test-supabase-connection.js');

console.log('\n🚀 Uygulama:');
console.log('npm start');
