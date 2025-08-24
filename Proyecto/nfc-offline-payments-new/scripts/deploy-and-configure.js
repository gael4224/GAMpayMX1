#!/usr/bin/env node

/**
 * Script para deployar el contrato y actualizar la configuración
 * Ejecutar: node scripts/deploy-and-configure.js
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Iniciando deployment y configuración del contrato...\n');

// Verificar que estamos en el directorio correcto
const packageJsonPath = path.join(__dirname, '..', 'package.json');
if (!fs.existsSync(packageJsonPath)) {
  console.error('❌ Error: No se encontró package.json. Ejecuta este script desde la raíz del proyecto.');
  process.exit(1);
}

// Verificar que .env existe
const envPath = path.join(__dirname, '..', '.env');
if (!fs.existsSync(envPath)) {
  console.log('⚠️  Archivo .env no encontrado. Creando template...');
  
  const envTemplate = `# Configuración de Monad Testnet
PRIVATE_KEY=tu_clave_privada_aqui
RPC_URL=https://rpc.testnet.monad.xyz
CHAIN_ID=1337

# Configuración del contrato
SENDER_WALLET=tu_wallet_remitente
RECEIVER_WALLET=tu_wallet_destinatario
MAX_TRANSACTION_AMOUNT=100
DAILY_LIMIT=1000
`;
  
  fs.writeFileSync(envPath, envTemplate);
  console.log('✅ Archivo .env creado. Por favor, configura tu PRIVATE_KEY y wallets.');
  console.log('💡 Ejecuta este script nuevamente después de configurar .env');
  process.exit(1);
}

// Verificar que PRIVATE_KEY está configurado
const envContent = fs.readFileSync(envPath, 'utf8');
if (!envContent.includes('PRIVATE_KEY=0x')) {
  console.error('❌ Error: PRIVATE_KEY no está configurado en .env');
  console.log('💡 Configura tu PRIVATE_KEY en el archivo .env y ejecuta este script nuevamente');
  process.exit(1);
}

console.log('✅ Configuración de .env verificada');

// Compilar el contrato
console.log('\n🔨 Compilando contrato...');
try {
  execSync('npx hardhat compile', { stdio: 'inherit' });
  console.log('✅ Contrato compilado correctamente');
} catch (error) {
  console.error('❌ Error al compilar el contrato:', error.message);
  process.exit(1);
}

// Deployar el contrato
console.log('\n🚀 Deployando contrato a Monad Testnet...');
try {
  execSync('node scripts/deploy-offline.js', { stdio: 'inherit' });
  console.log('✅ Contrato deployado correctamente');
} catch (error) {
  console.error('❌ Error al deployar el contrato:', error.message);
  process.exit(1);
}

// Verificar que se creó contract-address.json
const contractAddressPath = path.join(__dirname, '..', 'contract-address.json');
if (!fs.existsSync(contractAddressPath)) {
  console.error('❌ Error: No se encontró contract-address.json después del deploy');
  process.exit(1);
}

// Leer la dirección del contrato
const contractAddressData = JSON.parse(fs.readFileSync(contractAddressPath, 'utf8'));
const contractAddress = contractAddressData.contractAddress;

if (!contractAddress || contractAddress === '0x0000000000000000000000000000000000000000') {
  console.error('❌ Error: Dirección del contrato no válida');
  process.exit(1);
}

console.log(`✅ Contrato deployado en: ${contractAddress}`);

// Actualizar contract-config.json
console.log('\n⚙️  Actualizando configuración...');
const configPath = path.join(__dirname, '..', 'contract-config.json');
const config = {
  network: "Monad Testnet",
  rpcUrl: "https://rpc.testnet.monad.xyz",
  contractAddress: contractAddress,
  chainId: 1337,
  currency: "MONAD",
  decimals: 18,
  explorer: "https://explorer.testnet.monad.xyz",
  deployment: {
    status: "completed",
    deployer: contractAddressData.deployer || "unknown",
    deployHash: contractAddressData.deployHash || "unknown",
    deployTime: new Date().toISOString()
  }
};

fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
console.log('✅ contract-config.json actualizado');

// Actualizar contractService.ts con la nueva dirección
console.log('\n🔧 Actualizando contractService.ts...');
const contractServicePath = path.join(__dirname, '..', 'services', 'contractService.ts');
let contractServiceContent = fs.readFileSync(contractServicePath, 'utf8');

// Reemplazar la dirección del contrato
const addressRegex = /address: '0x[0-9a-fA-F]{40}'/;
contractServiceContent = contractServiceContent.replace(addressRegex, `address: '${contractAddress}'`);

fs.writeFileSync(contractServicePath, contractServiceContent);
console.log('✅ contractService.ts actualizado');

// Verificar el contrato
console.log('\n🔍 Verificando contrato...');
try {
  execSync('node scripts/query-users.js', { stdio: 'inherit' });
  console.log('✅ Contrato verificado correctamente');
} catch (error) {
  console.log('⚠️  Error al verificar contrato (puede ser normal si no hay usuarios registrados):', error.message);
}

console.log('\n🎉 ¡Deployment y configuración completados!');
console.log('\n📋 Resumen:');
console.log(`   📍 Contrato: ${contractAddress}`);
console.log(`   🌐 Red: Monad Testnet`);
console.log(`   🔗 Explorer: https://explorer.testnet.monad.xyz/address/${contractAddress}`);
console.log(`   ⚙️  Configuración: contract-config.json actualizado`);
console.log(`   🔧 Servicio: contractService.ts actualizado`);

console.log('\n🚀 Tu aplicación está lista para usar el contrato desplegado!');
console.log('💡 Ejecuta "npm start" para probar la aplicación');
