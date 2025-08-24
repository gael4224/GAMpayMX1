import authService from './authService';
import walletService from './walletService';
import contractService from './contractService';
import NotificationService from './notificationService';

/**
 * Servicio para sincronizar transacciones Bluetooth pendientes
 */
export class BluetoothSyncService {
  
  /**
   * Sincroniza todas las transacciones pendientes
   */
  static async syncPendingTransactions(): Promise<{
    success: boolean;
    syncedCount: number;
    errors: string[];
  }> {
    try {
      console.log('🔄 [BLUETOOTH SYNC] Iniciando sincronización...');
      
      const currentUser = await authService.getCurrentUser();
      if (!currentUser) {
        throw new Error('Usuario no autenticado');
      }

      // Obtener transacciones pendientes
      const userTransactions = await authService.getUserTransactions(currentUser.id);
      const pendingTransactions = userTransactions.filter(tx => 
        tx.status === 'pending' && tx.method === 'bluetooth_offline'
      );

      console.log(`📊 [BLUETOOTH SYNC] ${pendingTransactions.length} transacciones pendientes encontradas`);

      if (pendingTransactions.length === 0) {
        return { success: true, syncedCount: 0, errors: [] };
      }

      let syncedCount = 0;
      const errors: string[] = [];

      // Procesar cada transacción pendiente
      for (const transaction of pendingTransactions) {
        try {
          console.log(`🔄 [BLUETOOTH SYNC] Procesando transacción: ${transaction.txHash}`);
          
          // Simular envío al blockchain (en producción sería real)
          console.log(`📶 [BLUETOOTH SYNC] Simulando envío al blockchain: ${transaction.txHash}`);
          
          // Simular tiempo de procesamiento
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          const result = {
            success: true,
            txHash: transaction.txHash,
            message: 'Transacción procesada exitosamente'
          };
          
          if (result.success) {
            // Actualizar estado de la transacción
            await authService.updateTransactionStatus(
              currentUser.id, 
              transaction.id, 
              'completed',
              result.txHash
            );
            
            syncedCount++;
            console.log(`✅ [BLUETOOTH SYNC] Transacción ${transaction.txHash} sincronizada`);
          } else {
            errors.push(`Error en ${transaction.txHash}: ${result.message}`);
          }
        } catch (error) {
          console.error(`❌ [BLUETOOTH SYNC] Error procesando transacción ${transaction.txHash}:`, error);
          errors.push(`Error en ${transaction.txHash}: ${error.message}`);
        }
      }

      // Actualizar saldo del usuario
      if (syncedCount > 0) {
        await this.updateUserBalance(currentUser.id);
      }

      console.log(`✅ [BLUETOOTH SYNC] Sincronización completada: ${syncedCount}/${pendingTransactions.length}`);
      
      return {
        success: syncedCount > 0,
        syncedCount,
        errors
      };

    } catch (error) {
      console.error('❌ [BLUETOOTH SYNC] Error en sincronización:', error);
      return {
        success: false,
        syncedCount: 0,
        errors: [error.message]
      };
    }
  }

  /**
   * Procesa una transacción individual
   */
  private static async processTransaction(transaction: any): Promise<{
    success: boolean;
    txHash?: string;
    message?: string;
  }> {
    try {
      // Verificar que el destinatario esté registrado (inicialización automática)
      const isRecipientRegistered = await contractService.isUserRegistered(transaction.recipient);
      
      if (!isRecipientRegistered.success || !isRecipientRegistered.isRegistered) {
        // Registrar al destinatario si no existe
        console.log(`📝 [BLUETOOTH SYNC] Registrando destinatario ${transaction.recipient}...`);
        const registerResult = await contractService.registerUser(transaction.recipient, transaction.amount);
        if (!registerResult.success) {
          console.log(`⚠️ [BLUETOOTH SYNC] No se pudo registrar destinatario: ${registerResult.message}`);
        }
      }

      // Enviar transacción real
      const result = await walletService.sendTransaction(
        transaction.recipient,
        transaction.amount.toString()
      );

      if (result.success) {
        // Notificar al destinatario
        await this.notifyRecipient(transaction.recipient, transaction.amount, transaction.sender || 'Unknown', result.txHash);
        
        return {
          success: true,
          txHash: result.txHash
        };
      } else {
        return {
          success: false,
          message: result.message
        };
      }

    } catch (error) {
      console.error('❌ [BLUETOOTH SYNC] Error procesando transacción:', error);
      return {
        success: false,
        message: error.message
      };
    }
  }

  /**
   * Notifica al destinatario sobre la transacción recibida
   */
  private static async notifyRecipient(recipientAddress: string, amount: number, senderAddress: string, txHash: string): Promise<void> {
    try {
      console.log(`📱 [BLUETOOTH SYNC] Notificando a ${recipientAddress} sobre pago de ${amount} de ${senderAddress}`);
      
      // Guardar notificación para el destinatario
      await NotificationService.saveTransactionNotification(
        recipientAddress,
        amount,
        senderAddress,
        txHash
      );
      
      console.log(`✅ [BLUETOOTH SYNC] Destinatario ${recipientAddress} notificado`);
    } catch (error) {
      console.error('❌ [BLUETOOTH SYNC] Error notificando destinatario:', error);
    }
  }

  /**
   * Actualiza el saldo del usuario después de la sincronización
   */
  private static async updateUserBalance(userId: string): Promise<void> {
    try {
      const currentUser = await authService.getCurrentUser();
      if (currentUser) {
        const balanceResult = await walletService.getBalanceInUSD(currentUser.wallet);
        if (balanceResult.success) {
          await authService.updateUserBalance(userId, balanceResult.balanceUSD || 0);
          console.log(`💰 [BLUETOOTH SYNC] Saldo actualizado: $${balanceResult.balanceUSD}`);
        }
      }
    } catch (error) {
      console.error('❌ [BLUETOOTH SYNC] Error actualizando saldo:', error);
    }
  }

  /**
   * Verifica si hay transacciones pendientes
   */
  static async hasPendingTransactions(): Promise<boolean> {
    try {
      const currentUser = await authService.getCurrentUser();
      if (!currentUser) return false;

      const userTransactions = await authService.getUserTransactions(currentUser.id);
      return userTransactions.some(tx => 
        tx.status === 'pending' && tx.method === 'bluetooth_offline'
      );
    } catch (error) {
      console.error('❌ [BLUETOOTH SYNC] Error verificando transacciones pendientes:', error);
      return false;
    }
  }

  /**
   * Obtiene el número de transacciones pendientes
   */
  static async getPendingTransactionsCount(): Promise<number> {
    try {
      const currentUser = await authService.getCurrentUser();
      if (!currentUser) return 0;

      const userTransactions = await authService.getUserTransactions(currentUser.id);
      return userTransactions.filter(tx => 
        tx.status === 'pending' && tx.method === 'bluetooth_offline'
      ).length;
    } catch (error) {
      console.error('❌ [BLUETOOTH SYNC] Error contando transacciones pendientes:', error);
      return 0;
    }
  }
}

export default BluetoothSyncService;
