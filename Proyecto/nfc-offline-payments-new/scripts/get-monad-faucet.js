#!/usr/bin/env node

const { ethers } = require('ethers');

console.log('🚰 MONAD FAUCET HELPER');
console.log('========================');

// Dirección del faucet de Monad (ejemplo)
const FAUCET_ADDRESS = '0x0000000000000000000000000000000000000000'; // Reemplazar con dirección real

// Wallet de prueba que necesita MONAD
const testWallet = new ethers.Wallet('0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80');
const walletAddress = testWallet.address;

console.log(`📍 Dirección de la wallet: ${walletAddress}`);
console.log('');
console.log('📋 PASOS PARA OBTENER MONAD:');
console.log('1. Ve a https://faucet.monad.xyz');
console.log('2. Pega esta dirección:');
console.log(`   ${walletAddress}`);
console.log('3. Solicita MONAD (típicamente 0.1-1 MONAD)');
console.log('4. Espera la confirmación en la blockchain');
console.log('');
console.log('🔗 Enlaces útiles:');
console.log('- Faucet: https://faucet.monad.xyz');
console.log('- Explorer: https://explorer.monad.xyz');
console.log('- RPC: https://testnet-rpc.monad.xyz');
console.log('');
console.log('⚠️  NOTA: Este script solo muestra la dirección. Debes ir manualmente al faucet.');

// Verificar saldo actual (opcional)
async function checkBalance() {
  try {
    const provider = new ethers.providers.JsonRpcProvider('https://testnet-rpc.monad.xyz');
    const balance = await provider.getBalance(walletAddress);
    const formattedBalance = ethers.utils.formatEther(balance);
    console.log(`💰 Saldo actual: ${formattedBalance} MONAD`);
    
    if (parseFloat(formattedBalance) < 0.001) {
      console.log('❌ Saldo insuficiente. Necesitas obtener MONAD del faucet.');
    } else {
      console.log('✅ Saldo suficiente para transacciones.');
    }
  } catch (error) {
    console.log('❌ Error verificando saldo:', error.message);
  }
}

// Ejecutar verificación si se solicita
if (process.argv.includes('--check')) {
  checkBalance();
}
