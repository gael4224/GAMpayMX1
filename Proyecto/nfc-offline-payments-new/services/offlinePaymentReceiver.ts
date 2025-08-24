import authService from './authService';
import walletService from './walletService';

/**
 * Servicio para recibir pagos offline por Bluetooth
 */
export class OfflinePaymentReceiver {
  
  /**
   * Recibir un pago offline por Bluetooth
   */
  static async receiveOfflinePayment(paymentData: {
    sender: string;
    amount: number;
    txHash: string;
    timestamp: string;
    description?: string;
  }): Promise<{
    success: boolean;
    message: string;
    transaction?: any;
  }> {
    try {
      console.log('📶 [OFFLINE RECEIVER] Recibiendo pago offline...');
      console.log('📶 [OFFLINE RECEIVER] Datos del pago:', paymentData);
      
      // Verificar que el usuario esté autenticado
      const currentUser = await authService.getCurrentUser();
      if (!currentUser) {
        throw new Error('Usuario no autenticado');
      }
      
      // Verificar que la dirección del remitente sea válida
      if (!walletService.isValidAddress(paymentData.sender)) {
        throw new Error('Dirección del remitente inválida');
      }
      
      // Verificar que el monto sea válido
      if (paymentData.amount <= 0) {
        throw new Error('Monto inválido');
      }
      
      // Crear transacción de recepción
      const receivedTransaction = {
        id: paymentData.txHash,
        type: 'receive',
        amount: paymentData.amount,
        sender: paymentData.sender,
        recipient: currentUser.wallet,
        status: 'pending',
        txHash: paymentData.txHash,
        method: 'bluetooth_offline',
        timestamp: paymentData.timestamp,
        description: paymentData.description || `Pago offline de ${paymentData.sender.substring(0, 8)}...`
      };
      
      // Guardar transacción recibida
      await authService.addTransaction(currentUser.id, receivedTransaction);
      
      // Actualizar saldo local
      const newBalance = currentUser.balance + paymentData.amount;
      await authService.updateUserBalance(currentUser.id, newBalance);
      
      console.log(`✅ [OFFLINE RECEIVER] Pago recibido: ${paymentData.amount} MONAD de ${paymentData.sender}`);
      
      return {
        success: true,
        message: `Pago offline recibido: ${paymentData.amount} MONAD`,
        transaction: receivedTransaction
      };
      
    } catch (error: any) {
      console.error('❌ [OFFLINE RECEIVER] Error recibiendo pago:', error);
      return {
        success: false,
        message: `Error recibiendo pago: ${error.message}`
      };
    }
  }
  
  /**
   * Simular recepción de pago por Bluetooth
   */
  static async simulateBluetoothReception(): Promise<{
    success: boolean;
    message: string;
    paymentData?: any;
  }> {
    try {
      console.log('📶 [BLUETOOTH] Simulando recepción de pago por Bluetooth...');
      
      // Simular datos de pago recibidos por Bluetooth
      const mockPaymentData = {
        sender: '0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6',
        amount: Math.random() * 10 + 1, // 1-11 MONAD
        txHash: '0x' + Math.random().toString(16).substr(2, 64),
        timestamp: new Date().toISOString(),
        description: 'Pago offline simulado'
      };
      
      console.log('📶 [BLUETOOTH] Datos simulados recibidos:', mockPaymentData);
      
      // Simular tiempo de procesamiento Bluetooth
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Procesar el pago recibido
      const result = await this.receiveOfflinePayment(mockPaymentData);
      
      if (result.success) {
        console.log('✅ [BLUETOOTH] Pago simulado recibido exitosamente');
        return {
          success: true,
          message: 'Pago offline recibido por Bluetooth',
          paymentData: mockPaymentData
        };
      } else {
        throw new Error(result.message);
      }
      
    } catch (error: any) {
      console.error('❌ [BLUETOOTH] Error en simulación de recepción:', error);
      return {
        success: false,
        message: `Error en simulación: ${error.message}`
      };
    }
  }
  
  /**
   * Verificar si hay pagos pendientes de recepción
   */
  static async checkPendingReceptions(): Promise<{
    success: boolean;
    pendingCount: number;
    message: string;
  }> {
    try {
      const currentUser = await authService.getCurrentUser();
      if (!currentUser) {
        return {
          success: false,
          pendingCount: 0,
          message: 'Usuario no autenticado'
        };
      }
      
      const userTransactions = await authService.getUserTransactions(currentUser.id);
      const pendingReceptions = userTransactions.filter(tx => 
        tx.type === 'receive' && tx.status === 'pending' && tx.method === 'bluetooth_offline'
      );
      
      return {
        success: true,
        pendingCount: pendingReceptions.length,
        message: `${pendingReceptions.length} pagos pendientes de recepción`
      };
      
    } catch (error: any) {
      console.error('❌ [OFFLINE RECEIVER] Error verificando recepciones:', error);
      return {
        success: false,
        pendingCount: 0,
        message: `Error verificando recepciones: ${error.message}`
      };
    }
  }
}

export default OfflinePaymentReceiver;
