import AsyncStorage from '@react-native-async-storage/async-storage';
import { ethers } from 'ethers';

/**
 * Servicio para manejar notificaciones de pagos recibidos
 */
export class RecipientNotificationService {
  private static readonly NOTIFICATIONS_KEY = 'received_payments_notifications';
  private static readonly WALLET_ADDRESS_KEY = 'user_wallet_address';

  /**
   * Guardar dirección de wallet del usuario
   */
  static async saveWalletAddress(walletAddress: string): Promise<void> {
    try {
      await AsyncStorage.setItem(this.WALLET_ADDRESS_KEY, walletAddress);
      console.log(`📱 [RECIPIENT] Wallet address guardada: ${walletAddress}`);
    } catch (error) {
      console.error('❌ [RECIPIENT] Error guardando wallet address:', error);
    }
  }

  /**
   * Obtener dirección de wallet del usuario
   */
  static async getWalletAddress(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(this.WALLET_ADDRESS_KEY);
    } catch (error) {
      console.error('❌ [RECIPIENT] Error obteniendo wallet address:', error);
      return null;
    }
  }

  /**
   * Guardar notificación de pago recibido
   */
  static async saveReceivedPayment(transactionData: {
    from: string;
    to: string;
    amount: number;
    txHash: string;
    timestamp: string;
    description?: string;
  }): Promise<void> {
    try {
      const notifications = await this.getNotifications();
      
      const notification = {
        id: Date.now().toString(),
        type: 'payment_received',
        ...transactionData,
        read: false,
        createdAt: new Date().toISOString()
      };
      
      notifications.unshift(notification);
      await AsyncStorage.setItem(this.NOTIFICATIONS_KEY, JSON.stringify(notifications));
      
      console.log(`📱 [RECIPIENT] Notificación de pago guardada: ${transactionData.amount} MONAD de ${transactionData.from}`);
    } catch (error) {
      console.error('❌ [RECIPIENT] Error guardando notificación:', error);
    }
  }

  /**
   * Obtener todas las notificaciones
   */
  static async getNotifications(): Promise<any[]> {
    try {
      const notificationsJson = await AsyncStorage.getItem(this.NOTIFICATIONS_KEY);
      return notificationsJson ? JSON.parse(notificationsJson) : [];
    } catch (error) {
      console.error('❌ [RECIPIENT] Error obteniendo notificaciones:', error);
      return [];
    }
  }

  /**
   * Obtener notificaciones no leídas
   */
  static async getUnreadNotifications(): Promise<any[]> {
    try {
      const notifications = await this.getNotifications();
      return notifications.filter(n => !n.read);
    } catch (error) {
      console.error('❌ [RECIPIENT] Error obteniendo notificaciones no leídas:', error);
      return [];
    }
  }

  /**
   * Marcar notificación como leída
   */
  static async markAsRead(notificationId: string): Promise<void> {
    try {
      const notifications = await this.getNotifications();
      const notificationIndex = notifications.findIndex(n => n.id === notificationId);
      
      if (notificationIndex !== -1) {
        notifications[notificationIndex].read = true;
        await AsyncStorage.setItem(this.NOTIFICATIONS_KEY, JSON.stringify(notifications));
      }
    } catch (error) {
      console.error('❌ [RECIPIENT] Error marcando notificación como leída:', error);
    }
  }

  /**
   * Verificar si hay pagos pendientes para esta wallet
   */
  static async checkForPendingPayments(): Promise<{
    hasPending: boolean;
    pendingCount: number;
    totalAmount: number;
  }> {
    try {
      const walletAddress = await this.getWalletAddress();
      if (!walletAddress) {
        return { hasPending: false, pendingCount: 0, totalAmount: 0 };
      }

      const notifications = await this.getUnreadNotifications();
      const pendingPayments = notifications.filter(n => 
        n.type === 'payment_received' && 
        n.to.toLowerCase() === walletAddress.toLowerCase()
      );

      const totalAmount = pendingPayments.reduce((sum, payment) => sum + payment.amount, 0);

      return {
        hasPending: pendingPayments.length > 0,
        pendingCount: pendingPayments.length,
        totalAmount
      };
    } catch (error) {
      console.error('❌ [RECIPIENT] Error verificando pagos pendientes:', error);
      return { hasPending: false, pendingCount: 0, totalAmount: 0 };
    }
  }

  /**
   * Escanear blockchain real para pagos recibidos
   */
  static async scanBlockchainForPayments(): Promise<{
    success: boolean;
    newPayments: number;
    message?: string;
  }> {
    try {
      const walletAddress = await this.getWalletAddress();
      if (!walletAddress) {
        return { success: false, newPayments: 0, message: 'Wallet address no configurada' };
      }

      console.log(`🔍 [RECIPIENT] Escaneando blockchain real para ${walletAddress}...`);

      // Importar servicios necesarios
      const { ethers } = await import('ethers');
      
      // Usar múltiples providers de Monad Testnet para mayor confiabilidad
      const providers = [
        'https://rpc.testnet.monad.xyz',
        'https://testnet-rpc.monad.xyz',
        'https://rpc.testnet.monad.xyz:8545'
      ];
      
      let provider = null;
      let lastError = null;
      
      // Intentar conectar con diferentes providers
      for (const rpcUrl of providers) {
        try {
          console.log(`🔄 [RECIPIENT] Intentando conectar a ${rpcUrl}...`);
          provider = new ethers.providers.JsonRpcProvider(rpcUrl);
          
          // Verificar conexión
          const network = await provider.getNetwork();
          console.log(`✅ [RECIPIENT] Conectado a red: ${network.name} (Chain ID: ${network.chainId})`);
          
          // Obtener el último bloque
          const latestBlock = await provider.getBlockNumber();
          console.log(`📦 [RECIPIENT] Último bloque: ${latestBlock}`);
          
          // Escanear los últimos 50 bloques para transacciones (reducido para evitar timeouts)
          const startBlock = Math.max(0, latestBlock - 50);
          let newPayments = 0;
          
          console.log(`🔍 [RECIPIENT] Escaneando bloques ${startBlock} a ${latestBlock}...`);
          
          for (let blockNumber = startBlock; blockNumber <= latestBlock; blockNumber++) {
            try {
              const block = await provider.getBlockWithTransactions(blockNumber);
              
              // Buscar transacciones que lleguen a nuestra wallet
              const incomingTransactions = block.transactions.filter(tx => 
                tx.to && tx.to.toLowerCase() === walletAddress.toLowerCase()
              );
              
              for (const tx of incomingTransactions) {
                console.log(`💰 [RECIPIENT] Transacción encontrada: ${tx.hash}`);
                
                // Verificar que no esté ya registrada
                const existingNotifications = await this.getNotifications();
                const alreadyExists = existingNotifications.some(n => n.txHash === tx.hash);
                
                if (!alreadyExists) {
                  // Guardar nueva notificación
                  await this.saveReceivedPayment({
                    from: tx.from,
                    to: tx.to!,
                    amount: parseFloat(ethers.utils.formatEther(tx.value)),
                    txHash: tx.hash,
                    timestamp: new Date(block.timestamp * 1000).toISOString(),
                    description: `Transacción blockchain #${tx.hash.substring(0, 8)}`
                  });
                  
                  newPayments++;
                  console.log(`✅ [RECIPIENT] Nueva transacción registrada: ${tx.hash}`);
                }
              }
            } catch (blockError) {
              console.log(`⚠️ [RECIPIENT] Error escaneando bloque ${blockNumber}:`, blockError);
              continue; // Continuar con el siguiente bloque
            }
          }

          console.log(`✅ [RECIPIENT] Escaneo completado. ${newPayments} nuevos pagos encontrados.`);

          return {
            success: true,
            newPayments
          };
          
        } catch (providerError) {
          console.log(`❌ [RECIPIENT] Error con provider ${rpcUrl}:`, providerError);
          lastError = providerError;
          continue; // Intentar con el siguiente provider
        }
      }
      
      // Si todos los providers fallaron
      throw new Error(`No se pudo conectar a ningún provider de Monad Testnet. Último error: ${lastError?.message}`);

    } catch (error: any) {
      console.error('❌ [RECIPIENT] Error escaneando blockchain:', error);
      return {
        success: false,
        newPayments: 0,
        message: error.message || 'Error desconocido'
      };
    }
  }

  /**
   * Limpiar todas las notificaciones
   */
  static async clearAllNotifications(): Promise<void> {
    try {
      await AsyncStorage.removeItem(this.NOTIFICATIONS_KEY);
      console.log('✅ [RECIPIENT] Todas las notificaciones eliminadas');
    } catch (error) {
      console.error('❌ [RECIPIENT] Error limpiando notificaciones:', error);
    }
  }

  /**
   * Obtener estadísticas de pagos
   */
  static async getPaymentStats(): Promise<{
    totalReceived: number;
    totalPayments: number;
    lastPaymentDate?: string;
  }> {
    try {
      const notifications = await this.getNotifications();
      const payments = notifications.filter(n => n.type === 'payment_received');
      
      const totalReceived = payments.reduce((sum, payment) => sum + payment.amount, 0);
      const lastPayment = payments[0]; // El más reciente (ya está ordenado)

      return {
        totalReceived,
        totalPayments: payments.length,
        lastPaymentDate: lastPayment?.timestamp
      };
    } catch (error) {
      console.error('❌ [RECIPIENT] Error obteniendo estadísticas:', error);
      return {
        totalReceived: 0,
        totalPayments: 0
      };
    }
  }
}

export default RecipientNotificationService;
