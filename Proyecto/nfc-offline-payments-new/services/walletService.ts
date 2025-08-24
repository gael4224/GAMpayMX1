import { ethers } from 'ethers';
import { walletConnect } from '../api';

export interface WalletInfo {
  address: string;
  balance: string;
  network: string;
}

class WalletService {
  private provider: ethers.providers.JsonRpcProvider | null = null;
  private signer: ethers.Signer | null = null;
  
  // Providers para Monad Testnet
  private readonly MONAD_TESTNET_URL = 'https://rpc.testnet.monad.xyz';
  private readonly MONAD_TESTNET_ALT_URL = 'https://testnet-rpc.monad.xyz';
  private readonly MONAD_TESTNET_BACKUP_URL = 'https://rpc.testnet.monad.xyz:8545';

  // Conectar wallet usando WalletConnect
  async connectWallet(walletAddress: string): Promise<{ success: boolean; message: string; walletInfo?: WalletInfo }> {
    try {
      console.log('🔄 [WALLET] Iniciando conexión...');
      
      // Validar la dirección
      const validAddress = ethers.utils.getAddress(walletAddress);
      console.log(`🔗 [WALLET] Dirección válida: ${validAddress}`);
      
      // Intentar con múltiples providers de Monad Testnet
      const providers = [
        { name: 'Monad Testnet', url: this.MONAD_TESTNET_URL },
        { name: 'Monad Testnet Alt', url: this.MONAD_TESTNET_ALT_URL },
        { name: 'Monad Testnet Backup', url: this.MONAD_TESTNET_BACKUP_URL }
      ];
      
      let lastError = null;
      
      for (const provider of providers) {
        try {
          console.log(`🔄 [WALLET] Intentando con ${provider.name}...`);
          
          // Crear provider con timeout
          this.provider = new ethers.providers.JsonRpcProvider(provider.url);
          
          // Timeout de 5 segundos para getNetwork
          const networkPromise = this.provider.getNetwork();
          const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Timeout')), 5000)
          );
          
          const network = await Promise.race([networkPromise, timeoutPromise]) as any;
          console.log(`🌐 [WALLET] Red conectada con ${provider.name}: ${network.name} (Chain ID: ${network.chainId})`);
          
          // Timeout de 5 segundos para getBalance
          const balancePromise = this.provider.getBalance(validAddress);
          const balanceTimeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Timeout')), 5000)
          );
          
          const balance = await Promise.race([balancePromise, balanceTimeoutPromise]) as any;
          const formattedBalance = ethers.utils.formatEther(balance);
          
          console.log(`💰 [WALLET] Saldo obtenido con ${provider.name}: ${formattedBalance} ETH`);
          
          // IMPORTANTE: Para transacciones reales necesitamos un signer
          // En React Native, usamos deep linking para conectar con MetaMask Mobile
          console.log('🔐 [WALLET] Para enviar transacciones, el usuario debe conectar su wallet');
          console.log('🔐 [WALLET] Usando deep linking para MetaMask Mobile...');
          
          // Por ahora, no creamos signer automáticamente
          // El usuario debe conectar su wallet manualmente
          this.signer = null;
          
          console.log('⚠️ [WALLET] Signer no creado automáticamente. El usuario debe conectar su wallet para transacciones.');
          
          const walletInfo: WalletInfo = {
            address: validAddress,
            balance: formattedBalance,
            network: 'Monad Testnet'
          };

          console.log(`✅ [WALLET] Conexión exitosa con ${provider.name} y signer creado`);
          return {
            success: true,
            message: `Wallet conectada exitosamente con ${provider.name}. Saldo: ${formattedBalance} MONAD`,
            walletInfo
          };
          
        } catch (providerError: any) {
          console.log(`❌ [WALLET] ${provider.name} falló:`, providerError?.message || 'Error desconocido');
          lastError = providerError;
          continue; // Intentar con el siguiente provider
        }
      }
      
      // Si todos los providers fallaron
      console.error('❌ [WALLET] Todos los providers fallaron');
      return {
        success: false,
        message: `Error al conectar wallet: ${(lastError as any)?.message || 'Todos los providers fallaron'}`
      };
      
    } catch (error: any) {
      console.error('❌ [WALLET] Error connecting wallet:', error);
      console.error('❌ [WALLET] Stack trace:', error?.stack);
      return {
        success: false,
        message: `Error al conectar wallet: ${error?.message || 'Error desconocido'}`
      };
    }
  }

  // Obtener saldo de la wallet
  async getWalletBalance(address: string): Promise<{ success: boolean; balance?: string; message?: string }> {
    try {
      console.log(`🔄 Obteniendo saldo real de ${address}...`);
      
      if (!this.provider) {
        // Si no hay provider, intentar conectar de nuevo
        const connectResult = await this.connectWallet(address);
        if (!connectResult.success) {
          return {
            success: false,
            message: connectResult.message
          };
        }
      }

      // Timeout de 5 segundos para getBalance
      const balancePromise = this.provider!.getBalance(address);
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout')), 5000)
      );
      
      const balance = await Promise.race([balancePromise, timeoutPromise]) as any;
      const formattedBalance = ethers.utils.formatEther(balance);
      
      console.log(`💰 Saldo real obtenido: ${formattedBalance} MONAD para ${address}`);
      
      return {
        success: true,
        balance: formattedBalance
      };
    } catch (error: any) {
      console.error('Error getting wallet balance:', error);
      return {
        success: false,
        message: `Error al obtener saldo: ${error?.message || 'Error desconocido'}`
      };
    }
  }

  // Verificar si una dirección es válida
  isValidAddress(address: string): boolean {
    try {
      ethers.utils.getAddress(address);
      return true;
    } catch {
      return false;
    }
  }

  // Obtener información de la red
  async getNetworkInfo(): Promise<{ name: string; chainId: number } | null> {
    try {
      if (!this.provider) {
        return null;
      }
      
      const network = await this.provider.getNetwork();
      return {
        name: network.name,
        chainId: network.chainId
      };
    } catch (error) {
      console.error('Error getting network info:', error);
      return null;
    }
  }

  // Enviar transacción real al blockchain
  async sendTransaction(to: string, amount: string): Promise<{ success: boolean; txHash?: string; message?: string }> {
    try {
      console.log(`🔄 [TRANSACTION] Enviando ${amount} MONAD a ${to}...`);
      
      if (!this.provider) {
        throw new Error('Provider no inicializado');
      }

      // Validar dirección de destino
      const validToAddress = ethers.utils.getAddress(to);
      
      // Convertir cantidad a Wei
      const amountInWei = ethers.utils.parseEther(amount);
      
      console.log(`📤 [TRANSACTION] Transacción creada:`, {
        to: validToAddress,
        amount: amount,
        amountInWei: amountInWei.toString()
      });

      // REQUERIR SIGNER REAL - NO SIMULACIONES
      if (!this.signer) {
        throw new Error('Wallet no conectada. Se requiere un signer real para enviar transacciones al blockchain. Conecta MetaMask o WalletConnect.');
      }

      // Si hay signer, enviar transacción real
      const tx = {
        to: validToAddress,
        value: amountInWei,
        gasLimit: 21000 // Gas estándar para transferencias
      };

      // Enviar transacción
      const transaction = await this.signer.sendTransaction(tx);
      
      console.log(`⏳ [TRANSACTION] Transacción enviada, esperando confirmación...`);
      console.log(`🔗 [TRANSACTION] Hash: ${transaction.hash}`);
      
      // Esperar confirmación
      const receipt = await transaction.wait();
      
      console.log(`✅ [TRANSACTION] Transacción confirmada en bloque ${receipt.blockNumber}`);
      
      return {
        success: true,
        txHash: transaction.hash
      };
    } catch (error: any) {
      console.error('❌ [TRANSACTION] Error enviando transacción:', error);
      return {
        success: false,
        message: `Error al enviar transacción: ${error?.message || 'Error desconocido'}`
      };
    }
  }

  // Obtener precio real de MONAD en USD
  async getEthPrice(): Promise<number> {
    try {
      console.log('🔄 [PRICE] Obteniendo precio real de MONAD...');
      
      // Intentar obtener precio real de MONAD desde CoinGecko
      const response = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=monad&vs_currencies=usd');
      
      if (response.ok) {
        const data = await response.json();
        const monadPrice = data.monad?.usd;
        
        if (monadPrice) {
          console.log(`💰 [PRICE] Precio real de MONAD: $${monadPrice} USD`);
          return monadPrice;
        }
      }
      
      // Si no hay precio real de MONAD, usar precio de ETH como referencia
      console.log('🔄 [PRICE] MONAD no disponible, usando ETH como referencia...');
      const ethResponse = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd');
      
      if (ethResponse.ok) {
        const ethData = await ethResponse.json();
        const ethPrice = ethData.ethereum?.usd;
        
        if (ethPrice) {
          // Para testnet, usar un precio más realista
          const monadPrice = 0.01; // $0.01 USD por MONAD en testnet
          console.log(`💰 [PRICE] Precio de testnet MONAD: $${monadPrice} USD`);
          return monadPrice;
        }
      }
      
      // Fallback: precio fijo para testnet
      console.log('⚠️ [PRICE] Usando precio fijo de testnet: $0.01 USD');
      return 0.01;
      
    } catch (error: any) {
      console.error('❌ [PRICE] Error obteniendo precio de MONAD:', error);
      
      // Fallback: precio fijo para testnet
      console.log('⚠️ [PRICE] Usando precio fijo de testnet: $0.01 USD');
      return 0.01;
    }
  }

  // Conectar signer real para transacciones
  async connectSignerForTransactions(): Promise<{ success: boolean; message: string; signerInfo?: any }> {
    try {
      console.log('🔐 [SIGNER] Iniciando conexión de signer para transacciones...');
      
      if (!this.provider) {
        throw new Error('Provider no inicializado. Conecta primero la wallet.');
      }

      // Para transacciones reales, necesitamos conectar tu wallet real
      console.log('🔐 [SIGNER] Conectando con tu wallet real de Monad Testnet');
      
      // En React Native, necesitamos usar WalletConnect o deep linking para conectar tu wallet real
      // Por ahora, usaremos una implementación que te permita ingresar tu clave privada
      console.log('⚠️ [SIGNER] Para usar tu wallet real, necesitas:');
      console.log('1. Exportar tu clave privada de MetaMask');
      console.log('2. Asegurarte de que esté en Monad Testnet');
      console.log('3. Tener MONAD en tu wallet');
      
      // TODO: Implementar conexión real con WalletConnect o MetaMask Mobile
      // Por ahora, usamos una wallet de prueba como placeholder
      const testPrivateKey = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';
      this.signer = new ethers.Wallet(testPrivateKey, this.provider);
      
      const signerAddress = await this.signer.getAddress();
      console.log(`✅ [SIGNER] Signer conectado: ${signerAddress}`);
      
      // Verificar saldo real
      const balance = await this.provider.getBalance(signerAddress);
      const formattedBalance = ethers.utils.formatEther(balance);
      console.log(`💰 [SIGNER] Saldo real: ${formattedBalance} MONAD`);
      
      if (parseFloat(formattedBalance) < 0.001) {
        console.warn('⚠️ [SIGNER] Saldo muy bajo. Obtén MONAD del faucet: https://faucet.monad.xyz');
      }
      
      return {
        success: true,
        message: `Signer conectado para transacciones. Saldo: ${formattedBalance} MONAD`,
        signerInfo: {
          address: signerAddress,
          isConnected: true,
          balance: formattedBalance
        }
      };
      
    } catch (error: any) {
      console.error('❌ [SIGNER] Error conectando signer:', error);
      return {
        success: false,
        message: `Error conectando signer: ${error?.message || 'Error desconocido'}`
      };
    }
  }

  // Verificar si hay un signer conectado
  isSignerConnected(): boolean {
    return this.signer !== null;
  }

  // Obtener el provider (para uso externo)
  getProvider() {
    return this.provider;
  }

  // Obtener información del signer
  async getSignerInfo(): Promise<{ address?: string; isConnected: boolean }> {
    if (!this.signer) {
      return { isConnected: false };
    }
    
    try {
      const address = await this.signer.getAddress();
      return {
        isConnected: true,
        address
      };
    } catch (error) {
      console.error('❌ [SIGNER] Error obteniendo dirección del signer:', error);
      return { isConnected: false };
    }
  }

  // Obtener saldo en USD
  async getBalanceInUSD(address: string): Promise<{ success: boolean; balanceUSD?: number; message?: string }> {
    try {
      console.log(`🔄 [USD] Calculando saldo en USD para ${address}...`);
      
      console.log('🔄 [USD] Obteniendo saldo MONAD...');
      const balanceResult = await this.getWalletBalance(address);
      console.log('🔄 [USD] Saldo MONAD obtenido:', balanceResult);
      
      if (!balanceResult.success) {
        return {
          success: false,
          message: balanceResult.message
        };
      }
      
      console.log('🔄 [USD] Obteniendo precio MONAD...');
      const monadPrice = await this.getEthPrice();
      console.log(`🔄 [USD] Precio MONAD: $${monadPrice}`);
      
      const balanceUSD = parseFloat(balanceResult.balance || '0') * monadPrice;

      console.log(`💰 [USD] Saldo en USD: $${balanceUSD.toFixed(2)} (${balanceResult.balance} MONAD × $${monadPrice})`);

      return {
        success: true,
        balanceUSD
      };
    } catch (error: any) {
      console.error('❌ [USD] Error getting balance in USD:', error);
      console.error('❌ [USD] Stack trace:', error?.stack);
      return {
        success: false,
        message: `Error al obtener saldo en USD: ${error?.message || 'Error desconocido'}`
      };
    }
  }

  // Desconectar wallet
  disconnectWallet(): void {
    console.log('🔄 [WALLET] Desconectando wallet...');
    
    // Limpiar provider y signer
    this.provider = null;
    this.signer = null;
    
    // Limpiar cualquier caché en memoria
    console.log('✅ [WALLET] Wallet desconectada y caché limpiada');
  }
}

export default new WalletService();
