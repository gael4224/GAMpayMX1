import { ethers } from 'ethers';

// ABI del contrato OfflinePayments
const CONTRACT_ABI = [
  // Constructor
  "constructor(address _senderWallet, address _receiverWallet, uint256 _maxTransactionAmount, uint256 _dailyLimit)",
  
  // Variables públicas
  "function owner() external view returns (address)",
  "function senderWallet() external view returns (address)",
  "function receiverWallet() external view returns (address)",
  "function maxTransactionAmount() external view returns (uint256)",
  "function dailyLimit() external view returns (uint256)",
  "function dailySpent() external view returns (uint256)",
  "function lastResetDay() external view returns (uint256)",
  
  // Funciones principales
  "function registerUser(uint256 _initialBalance) external payable",
  "function createOfflinePayment(uint256 _amount, string memory _description) external returns (bytes32)",
  "function executeOfflinePayment(bytes32 _transactionId) external",
  "function cancelOfflinePayment(bytes32 _transactionId) external",
  
  // Funciones de consulta
  "function getBalance(address _user) external view returns (uint256)",
  "function getUserInfo(address _user) external view returns (address walletAddress, uint256 balance, uint256 totalSent, uint256 totalReceived, bool isRegistered, uint256 lastActivity)",
  "function getTransactionInfo(bytes32 _transactionId) external view returns (address from, address to, uint256 amount, string description, uint256 timestamp, bool executed, bool cancelled, bytes32 transactionId)",
  "function getUserTransactions(address _user) external view returns (bytes32[])",
  "function isUserRegistered(address _user) external view returns (bool)",
  "function getLimitsInfo() external view returns (uint256 _maxTransactionAmount, uint256 _dailyLimit, uint256 _dailySpent, uint256 _remainingToday)",
  "function getWalletsInfo() external view returns (address _senderWallet, address _receiverWallet, address _owner)",
  "function getContractStats() external view returns (uint256 totalUsers, uint256 totalTransactions, uint256 totalVolume)",
  
  // Funciones de administración
  "function addBalance(address _user, uint256 _amount) external payable",
  "function updateLimits(uint256 _newMaxTransactionAmount, uint256 _newDailyLimit) external",
  "function updateWallets(address _newSenderWallet, address _newReceiverWallet) external",
  
  // Eventos
  "event UserRegistered(address indexed user, uint256 timestamp)",
  "event PaymentSent(bytes32 indexed transactionId, address indexed from, address indexed to, uint256 amount, string description, uint256 timestamp)",
  "event PaymentReceived(bytes32 indexed transactionId, address indexed to, uint256 amount, uint256 timestamp)",
  "event BalanceUpdated(address indexed user, uint256 newBalance, uint256 timestamp)",
  "event TransactionCancelled(bytes32 indexed transactionId, address indexed from, uint256 timestamp)"
];

// Configuración del contrato
const CONTRACT_CONFIG = {
  address: '0x0000000000000000000000000000000000000000', // Placeholder - se actualizará después del deploy
  rpcUrl: 'https://rpc.testnet.monad.xyz',
  chainId: 1337
};

class ContractService {
  private provider: ethers.providers.JsonRpcProvider | null = null;
  private contract: ethers.Contract | null = null;
  private signer: ethers.Signer | null = null;
  private isInitialized: boolean = false;

  // Inicializar el servicio
  async initialize(providerUrl: string, contractAddress?: string) {
    try {
      if (this.isInitialized) {
        console.log('✅ [CONTRACT] Servicio ya inicializado');
        return { success: true };
      }

      console.log('🔄 [CONTRACT] Inicializando servicio de contrato...');
      
      this.provider = new ethers.providers.JsonRpcProvider(providerUrl);
      
      const address = contractAddress || CONTRACT_CONFIG.address;
      this.contract = new ethers.Contract(address, CONTRACT_ABI, this.provider);
      
      this.isInitialized = true;
      console.log('✅ [CONTRACT] Servicio inicializado correctamente');
      return { success: true };
    } catch (error) {
      console.error('❌ [CONTRACT] Error al inicializar:', error);
      return { success: false, message: 'Error al inicializar contrato' };
    }
  }

  // Inicialización automática
  async ensureInitialized() {
    if (!this.isInitialized) {
      return await this.initialize(CONTRACT_CONFIG.rpcUrl);
    }
    return { success: true };
  }

  // Conectar wallet al contrato
  async connectWallet(privateKey: string) {
    try {
      if (!this.provider) {
        throw new Error('Provider no inicializado');
      }

      this.signer = new ethers.Wallet(privateKey, this.provider);
      this.contract = this.contract?.connect(this.signer) || null;
      
      console.log('✅ [CONTRACT] Wallet conectada al contrato');
      return { success: true };
    } catch (error) {
      console.error('❌ [CONTRACT] Error al conectar wallet:', error);
      return { success: false, message: 'Error al conectar wallet' };
    }
  }

  // Registrar usuario en el contrato
  async registerUser(walletAddress: string, initialBalance: number) {
    try {
      await this.ensureInitialized();
      
      if (!this.contract) {
        throw new Error('Contrato no inicializado');
      }

      console.log(`🔄 [CONTRACT] Registrando usuario ${walletAddress} con saldo inicial: ${initialBalance}`);
      
      // Verificar que la dirección sea válida
      const validAddress = ethers.utils.getAddress(walletAddress);
      
      // Para registro de usuario, no necesitamos enviar valor
      // El contrato maneja el saldo inicial internamente
      const tx = await this.contract.registerUser(initialBalance);
      
      console.log(`🔄 [CONTRACT] Registro enviado: ${tx.hash}`);
      
      const receipt = await tx.wait();
      
      console.log(`✅ [CONTRACT] Usuario registrado en bloque: ${receipt.blockNumber}`);
      
      return {
        success: true,
        txHash: tx.hash,
        blockNumber: receipt.blockNumber
      };
    } catch (error: any) {
      console.error('❌ [CONTRACT] Error al registrar usuario:', error);
      return {
        success: false,
        message: error.message || 'Error al registrar usuario'
      };
    }
  }

  // Crear pago offline
  async createOfflinePayment(amount: number, description: string = '') {
    try {
      if (!this.contract || !this.signer) {
        throw new Error('Contrato o signer no inicializado');
      }

      console.log(`🔄 [CONTRACT] Creando pago offline: ${amount} MONAD`);
      
      const amountWei = ethers.utils.parseEther(amount.toString());
      
      // Crear transacción offline
      const tx = await this.contract.createOfflinePayment(amountWei, description);
      
      console.log(`🔄 [CONTRACT] Transacción offline creada: ${tx.hash}`);
      
      const receipt = await tx.wait();
      
      // Obtener transactionId del evento
      const event = receipt.events?.find(e => e.event === 'PaymentSent');
      const transactionId = event?.args?.transactionId || '0x';
      
      console.log(`✅ [CONTRACT] Pago offline creado. ID: ${transactionId}`);
      
      return {
        success: true,
        txHash: tx.hash,
        transactionId: transactionId,
        blockNumber: receipt.blockNumber
      };
    } catch (error: any) {
      console.error('❌ [CONTRACT] Error al crear pago offline:', error);
      return {
        success: false,
        message: error.message || 'Error al crear pago offline'
      };
    }
  }

  // Ejecutar pago offline
  async executeOfflinePayment(transactionId: string) {
    try {
      if (!this.contract || !this.signer) {
        throw new Error('Contrato o signer no inicializado');
      }

      console.log(`🔄 [CONTRACT] Ejecutando pago offline: ${transactionId}`);
      
      const tx = await this.contract.executeOfflinePayment(transactionId);
      
      console.log(`🔄 [CONTRACT] Ejecución enviada: ${tx.hash}`);
      
      const receipt = await tx.wait();
      
      console.log(`✅ [CONTRACT] Pago offline ejecutado en bloque: ${receipt.blockNumber}`);
      
      return {
        success: true,
        txHash: tx.hash,
        blockNumber: receipt.blockNumber
      };
    } catch (error: any) {
      console.error('❌ [CONTRACT] Error al ejecutar pago offline:', error);
      return {
        success: false,
        message: error.message || 'Error al ejecutar pago offline'
      };
    }
  }

  // Cancelar pago offline
  async cancelOfflinePayment(transactionId: string) {
    try {
      if (!this.contract || !this.signer) {
        throw new Error('Contrato o signer no inicializado');
      }

      console.log(`🔄 [CONTRACT] Cancelando pago offline: ${transactionId}`);
      
      const tx = await this.contract.cancelOfflinePayment(transactionId);
      
      console.log(`🔄 [CONTRACT] Cancelación enviada: ${tx.hash}`);
      
      const receipt = await tx.wait();
      
      console.log(`✅ [CONTRACT] Pago offline cancelado en bloque: ${receipt.blockNumber}`);
      
      return {
        success: true,
        txHash: tx.hash,
        blockNumber: receipt.blockNumber
      };
    } catch (error: any) {
      console.error('❌ [CONTRACT] Error al cancelar pago offline:', error);
      return {
        success: false,
        message: error.message || 'Error al cancelar pago offline'
      };
    }
  }

  // Obtener saldo del usuario
  async getBalance(address: string) {
    try {
      if (!this.contract) {
        throw new Error('Contrato no inicializado');
      }

      console.log(`🔄 [CONTRACT] Obteniendo saldo para ${address}`);
      
      const balanceWei = await this.contract.getBalance(address);
      const balanceEth = ethers.utils.formatEther(balanceWei);
      
      console.log(`💰 [CONTRACT] Saldo: ${balanceEth} MONAD`);
      
      return {
        success: true,
        balance: parseFloat(balanceEth)
      };
    } catch (error: any) {
      console.error('❌ [CONTRACT] Error al obtener saldo:', error);
      return {
        success: false,
        message: error.message || 'Error al obtener saldo'
      };
    }
  }

  // Obtener información de usuario
  async getUserInfo(address: string) {
    try {
      if (!this.contract) {
        throw new Error('Contrato no inicializado');
      }

      console.log(`🔄 [CONTRACT] Obteniendo información de usuario: ${address}`);
      
      const userInfo = await this.contract.getUserInfo(address);
      
      return {
        success: true,
        userInfo: {
          walletAddress: userInfo.walletAddress,
          balance: ethers.utils.formatEther(userInfo.balance),
          totalSent: ethers.utils.formatEther(userInfo.totalSent),
          totalReceived: ethers.utils.formatEther(userInfo.totalReceived),
          isRegistered: userInfo.isRegistered,
          lastActivity: userInfo.lastActivity.toNumber()
        }
      };
    } catch (error: any) {
      console.error('❌ [CONTRACT] Error al obtener información de usuario:', error);
      return {
        success: false,
        message: error.message || 'Error al obtener información de usuario'
      };
    }
  }

  // Obtener información de transacción
  async getTransactionInfo(transactionId: string) {
    try {
      if (!this.contract) {
        throw new Error('Contrato no inicializado');
      }

      console.log(`🔄 [CONTRACT] Obteniendo información de transacción: ${transactionId}`);
      
      const tx = await this.contract.getTransactionInfo(transactionId);
      
      return {
        success: true,
        transaction: {
          from: tx.from,
          to: tx.to,
          amount: ethers.utils.formatEther(tx.amount),
          description: tx.description,
          timestamp: tx.timestamp.toNumber(),
          executed: tx.executed,
          cancelled: tx.cancelled,
          transactionId: tx.transactionId
        }
      };
    } catch (error: any) {
      console.error('❌ [CONTRACT] Error al obtener información de transacción:', error);
      return {
        success: false,
        message: error.message || 'Error al obtener información de transacción'
      };
    }
  }

  // Obtener transacciones de usuario
  async getUserTransactions(address: string) {
    try {
      if (!this.contract) {
        throw new Error('Contrato no inicializado');
      }

      console.log(`🔄 [CONTRACT] Obteniendo transacciones de usuario: ${address}`);
      
      const transactionIds = await this.contract.getUserTransactions(address);
      
      return {
        success: true,
        transactionIds: transactionIds
      };
    } catch (error: any) {
      console.error('❌ [CONTRACT] Error al obtener transacciones de usuario:', error);
      return {
        success: false,
        message: error.message || 'Error al obtener transacciones de usuario'
      };
    }
  }

  // Verificar si usuario está registrado
  async isUserRegistered(address: string) {
    try {
      await this.ensureInitialized();
      
      if (!this.contract) {
        throw new Error('Contrato no inicializado');
      }

      const isRegistered = await this.contract.isUserRegistered(address);
      
      return {
        success: true,
        isRegistered: isRegistered
      };
    } catch (error: any) {
      console.error('❌ [CONTRACT] Error al verificar registro de usuario:', error);
      return {
        success: false,
        message: error.message || 'Error al verificar registro de usuario'
      };
    }
  }

  // Obtener información de límites
  async getLimitsInfo() {
    try {
      if (!this.contract) {
        throw new Error('Contrato no inicializado');
      }

      const limits = await this.contract.getLimitsInfo();
      
      return {
        success: true,
        limits: {
          maxTransactionAmount: ethers.utils.formatEther(limits._maxTransactionAmount),
          dailyLimit: ethers.utils.formatEther(limits._dailyLimit),
          dailySpent: ethers.utils.formatEther(limits._dailySpent),
          remainingToday: ethers.utils.formatEther(limits._remainingToday)
        }
      };
    } catch (error: any) {
      console.error('❌ [CONTRACT] Error al obtener información de límites:', error);
      return {
        success: false,
        message: error.message || 'Error al obtener información de límites'
      };
    }
  }

  // Obtener información de wallets
  async getWalletsInfo() {
    try {
      if (!this.contract) {
        throw new Error('Contrato no inicializado');
      }

      const wallets = await this.contract.getWalletsInfo();
      
      return {
        success: true,
        wallets: {
          senderWallet: wallets._senderWallet,
          receiverWallet: wallets._receiverWallet,
          owner: wallets._owner
        }
      };
    } catch (error: any) {
      console.error('❌ [CONTRACT] Error al obtener información de wallets:', error);
      return {
        success: false,
        message: error.message || 'Error al obtener información de wallets'
      };
    }
  }

  // Consultar múltiples usuarios registrados
  async getRegisteredUsers(addresses: string[]) {
    try {
      if (!this.contract) {
        throw new Error('Contrato no inicializado');
      }

      console.log(`🔄 [CONTRACT] Consultando ${addresses.length} usuarios...`);
      
      const users = [];
      
      for (const address of addresses) {
        try {
          const userInfo = await this.contract.getUserInfo(address);
          if (userInfo.isRegistered) {
            users.push({
              address: address,
              balance: ethers.utils.formatEther(userInfo.balance),
              totalSent: ethers.utils.formatEther(userInfo.totalSent),
              totalReceived: ethers.utils.formatEther(userInfo.totalReceived),
              lastActivity: userInfo.lastActivity.toNumber(),
              isRegistered: userInfo.isRegistered
            });
          }
        } catch (error) {
          console.log(`⚠️ Usuario ${address} no encontrado o no registrado`);
        }
      }
      
      return {
        success: true,
        users: users,
        totalUsers: users.length
      };
    } catch (error: any) {
      console.error('❌ [CONTRACT] Error al consultar usuarios:', error);
      return {
        success: false,
        message: error.message || 'Error al consultar usuarios'
      };
    }
  }

  // Obtener estadísticas del contrato
  async getContractStats() {
    try {
      if (!this.contract) {
        throw new Error('Contrato no inicializado');
      }

      const stats = await this.contract.getContractStats();
      
      return {
        success: true,
        stats: {
          totalUsers: stats.totalUsers.toNumber(),
          totalTransactions: stats.totalTransactions.toNumber(),
          totalVolume: ethers.utils.formatEther(stats.totalVolume)
        }
      };
    } catch (error: any) {
      console.error('❌ [CONTRACT] Error al obtener estadísticas:', error);
      return {
        success: false,
        message: error.message || 'Error al obtener estadísticas'
      };
    }
  }

  // Agregar saldo (solo para testing)
  async addBalance(address: string, amount: number) {
    try {
      if (!this.contract || !this.signer) {
        throw new Error('Contrato o signer no inicializado');
      }

      console.log(`🔄 [CONTRACT] Agregando saldo: ${amount} a ${address}`);
      
      const amountWei = ethers.utils.parseEther(amount.toString());
      const tx = await this.contract.addBalance(address, amountWei);
      
      await tx.wait();
      
      console.log(`✅ [CONTRACT] Saldo agregado correctamente`);
      
      return { success: true };
    } catch (error: any) {
      console.error('❌ [CONTRACT] Error al agregar saldo:', error);
      return {
        success: false,
        message: error.message || 'Error al agregar saldo'
      };
    }
  }

  // Escuchar eventos de pago
  async listenToPaymentEvents(callback: (event: any) => void) {
    try {
      if (!this.contract) {
        throw new Error('Contrato no inicializado');
      }

      console.log('🔄 [CONTRACT] Escuchando eventos de pago...');
      
      this.contract.on('PaymentSent', (transactionId, from, to, amount, description, timestamp) => {
        console.log('📡 [CONTRACT] Evento PaymentSent recibido:', {
          transactionId,
          from,
          to,
          amount: ethers.utils.formatEther(amount),
          description,
          timestamp: timestamp.toNumber()
        });
        
        callback({
          type: 'PaymentSent',
          transactionId,
          from,
          to,
          amount: ethers.utils.formatEther(amount),
          description,
          timestamp: timestamp.toNumber()
        });
      });

      this.contract.on('PaymentReceived', (transactionId, to, amount, timestamp) => {
        console.log('📡 [CONTRACT] Evento PaymentReceived recibido:', {
          transactionId,
          to,
          amount: ethers.utils.formatEther(amount),
          timestamp: timestamp.toNumber()
        });
        
        callback({
          type: 'PaymentReceived',
          transactionId,
          to,
          amount: ethers.utils.formatEther(amount),
          timestamp: timestamp.toNumber()
        });
      });

      return { success: true };
    } catch (error: any) {
      console.error('❌ [CONTRACT] Error al escuchar eventos:', error);
      return {
        success: false,
        message: error.message || 'Error al escuchar eventos'
      };
    }
  }

  // Detener escucha de eventos
  stopListening() {
    if (this.contract) {
      this.contract.removeAllListeners();
      console.log('🛑 [CONTRACT] Escucha de eventos detenida');
    }
  }

  // Obtener información del contrato
  async getContractInfo() {
    try {
      if (!this.contract) {
        throw new Error('Contrato no inicializado');
      }

      const info = await this.contract.getContractInfo();
      
      return {
        success: true,
        totalTransactions: info.totalTransactions.toNumber(),
        contractBalance: ethers.utils.formatEther(info.contractBalance)
      };
    } catch (error: any) {
      console.error('❌ [CONTRACT] Error al obtener información:', error);
      return {
        success: false,
        message: error.message || 'Error al obtener información'
      };
    }
  }
}

export default new ContractService();
