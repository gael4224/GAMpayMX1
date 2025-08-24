#!/usr/bin/env node

const AsyncStorage = require('@react-native-async-storage/async-storage').default;

async function clearSimulatedData() {
  try {
    console.log('🧹 Limpiando datos simulados...');
    
    // Claves a limpiar
    const keysToRemove = [
      'gamPay_users',
      'current_user',
      'wallet_connection',
      'user_balance',
      'user_transactions',
      'wallet_provider',
      'received_payments_notifications',
      'user_wallet_address',
      'gamPay_notifications'
    ];
    
    let removedCount = 0;
    
    for (const key of keysToRemove) {
      try {
        await AsyncStorage.removeItem(key);
        console.log(`✅ Eliminado: ${key}`);
        removedCount++;
      } catch (error) {
        console.log(`⚠️ No se pudo eliminar ${key}:`, error.message);
      }
    }
    
    console.log(`\n🎉 Limpieza completada! ${removedCount} elementos eliminados.`);
    console.log('\n📝 Datos eliminados:');
    console.log('• Usuarios registrados');
    console.log('• Usuario actual');
    console.log('• Conexiones de wallet');
    console.log('• Balances de usuario');
    console.log('• Transacciones');
    console.log('• Notificaciones');
    console.log('• Configuraciones de wallet');
    
    console.log('\n🚀 Ahora puedes registrar un nuevo usuario con datos reales del blockchain.');
    
  } catch (error) {
    console.error('❌ Error durante la limpieza:', error);
  }
}

// Ejecutar limpieza
clearSimulatedData();
