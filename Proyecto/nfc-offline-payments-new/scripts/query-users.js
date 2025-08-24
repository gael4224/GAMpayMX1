const { ethers } = require('ethers');
const fs = require('fs');
const path = require('path');

// Configuración
const MONAD_TESTNET_RPC = 'https://rpc.testnet.monad.xyz';
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS || '0x0000000000000000000000000000000000000000';

// ABI simplificado para consultas
const CONTRACT_ABI = [
  "function getUserInfo(address _user) external view returns (address walletAddress, uint256 balance, uint256 totalSent, uint256 totalReceived, bool isRegistered, uint256 lastActivity)",
  "function isUserRegistered(address _user) external view returns (bool)",
  "function getWalletsInfo() external view returns (address _senderWallet, address _receiverWallet, address _owner)",
  "function getLimitsInfo() external view returns (uint256 _maxTransactionAmount, uint256 _dailyLimit, uint256 _dailySpent, uint256 _remainingToday)"
];

async function queryUsers() {
  try {
    console.log('🔍 Consultando usuarios registrados...');
    
    // Conectar al provider
    const provider = new ethers.providers.JsonRpcProvider(MONAD_TESTNET_RPC);
    console.log('✅ Conectado a Monad Testnet');
    
    // Conectar al contrato
    const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
    console.log('✅ Conectado al contrato:', CONTRACT_ADDRESS);
    
    // Obtener información de wallets configuradas
    console.log('\n📋 Wallets Configuradas:');
    const wallets = await contract.getWalletsInfo();
    console.log('  - Wallet Remitente:', wallets._senderWallet);
    console.log('  - Wallet Destinataria:', wallets._receiverWallet);
    console.log('  - Owner:', wallets._owner);
    
    // Obtener información de límites
    console.log('\n📊 Límites del Contrato:');
    const limits = await contract.getLimitsInfo();
    console.log('  - Límite por transacción:', ethers.utils.formatEther(limits._maxTransactionAmount), 'MONAD');
    console.log('  - Límite diario:', ethers.utils.formatEther(limits._dailyLimit), 'MONAD');
    console.log('  - Gastado hoy:', ethers.utils.formatEther(limits._dailySpent), 'MONAD');
    console.log('  - Restante hoy:', ethers.utils.formatEther(limits._remainingToday), 'MONAD');
    
    // Lista de direcciones para consultar (puedes agregar más)
    const addressesToCheck = [
      wallets._senderWallet,
      wallets._receiverWallet,
      wallets._owner,
      // Agregar más direcciones aquí
    ];
    
    console.log('\n👥 Consultando Usuarios Registrados:');
    console.log('=====================================');
    
    let registeredUsers = 0;
    
    for (const address of addressesToCheck) {
      try {
        const isRegistered = await contract.isUserRegistered(address);
        
        if (isRegistered) {
          const userInfo = await contract.getUserInfo(address);
          
          console.log(`\n✅ Usuario Registrado: ${address}`);
          console.log(`   Saldo: ${ethers.utils.formatEther(userInfo.balance)} MONAD`);
          console.log(`   Total Enviado: ${ethers.utils.formatEther(userInfo.totalSent)} MONAD`);
          console.log(`   Total Recibido: ${ethers.utils.formatEther(userInfo.totalReceived)} MONAD`);
          console.log(`   Última Actividad: ${new Date(userInfo.lastActivity.toNumber() * 1000).toLocaleString()}`);
          
          registeredUsers++;
        } else {
          console.log(`❌ No Registrado: ${address}`);
        }
      } catch (error) {
        console.log(`⚠️ Error consultando ${address}:`, error.message);
      }
    }
    
    console.log('\n📈 Resumen:');
    console.log(`   Total de usuarios registrados: ${registeredUsers}`);
    console.log(`   Direcciones consultadas: ${addressesToCheck.length}`);
    
    // Guardar resultados en archivo
    const results = {
      timestamp: new Date().toISOString(),
      contractAddress: CONTRACT_ADDRESS,
      wallets: {
        sender: wallets._senderWallet,
        receiver: wallets._receiverWallet,
        owner: wallets._owner
      },
      limits: {
        maxTransaction: ethers.utils.formatEther(limits._maxTransactionAmount),
        dailyLimit: ethers.utils.formatEther(limits._dailyLimit),
        dailySpent: ethers.utils.formatEther(limits._dailySpent),
        remainingToday: ethers.utils.formatEther(limits._remainingToday)
      },
      totalRegisteredUsers: registeredUsers
    };
    
    fs.writeFileSync(
      path.join(__dirname, '../user-query-results.json'),
      JSON.stringify(results, null, 2)
    );
    
    console.log('\n💾 Resultados guardados en user-query-results.json');
    
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

// Función para consultar un usuario específico
async function querySpecificUser(address) {
  try {
    console.log(`🔍 Consultando usuario específico: ${address}`);
    
    const provider = new ethers.providers.JsonRpcProvider(MONAD_TESTNET_RPC);
    const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
    
    const isRegistered = await contract.isUserRegistered(address);
    
    if (isRegistered) {
      const userInfo = await contract.getUserInfo(address);
      
      console.log('\n✅ Usuario Encontrado:');
      console.log('=====================');
      console.log(`Dirección: ${address}`);
      console.log(`Registrado: ${userInfo.isRegistered}`);
      console.log(`Saldo: ${ethers.utils.formatEther(userInfo.balance)} MONAD`);
      console.log(`Total Enviado: ${ethers.utils.formatEther(userInfo.totalSent)} MONAD`);
      console.log(`Total Recibido: ${ethers.utils.formatEther(userInfo.totalReceived)} MONAD`);
      console.log(`Última Actividad: ${new Date(userInfo.lastActivity.toNumber() * 1000).toLocaleString()}`);
    } else {
      console.log(`❌ Usuario ${address} no está registrado`);
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

// Ejecutar consulta
if (require.main === module) {
  const userAddress = process.argv[2];
  
  if (userAddress) {
    querySpecificUser(userAddress);
  } else {
    queryUsers();
  }
}

module.exports = { queryUsers, querySpecificUser };
