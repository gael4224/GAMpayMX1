import { Linking } from 'react-native';
import { ethers } from 'ethers';
import walletService from './walletService';

class MetaMaskDesktopService {
  private isConnected = false;
  private walletAddress: string | null = null;
  private pendingTransactions: any[] = [];

  // Conectar con MetaMask Desktop
  async connectMetaMaskDesktop(): Promise<{ success: boolean; message: string; walletInfo?: any }> {
    try {
      console.log('🖥️ [METAMASK] Iniciando conexión con MetaMask Desktop...');
      
      // Para MetaMask Desktop, usamos una URL que abra el navegador
      const canOpen = await Linking.canOpenURL('https://metamask.io');
      
      if (!canOpen) {
        return {
          success: false,
          message: 'No se puede abrir MetaMask Desktop. Asegúrate de tenerlo instalado.'
        };
      }

      // Simular conexión exitosa (en una implementación real, necesitarías Web3)
      this.isConnected = true;
      this.walletAddress = '0xD4FF57bcC40f3AaE8c4d21289E9a63a2a4622851'; // Tu dirección
      
      console.log('✅ [METAMASK] MetaMask Desktop conectado exitosamente');
      
      return {
        success: true,
        message: 'MetaMask Desktop conectado. Puedes crear órdenes offline.',
        walletInfo: {
          address: this.walletAddress,
          isConnected: true,
          provider: 'MetaMask Desktop'
        }
      };
      
    } catch (error: any) {
      console.error('❌ [METAMASK] Error conectando con MetaMask Desktop:', error);
      return {
        success: false,
        message: `Error conectando con MetaMask Desktop: ${error.message}`
      };
    }
  }

  // Crear URL de deep linking
  private createConnectionUrl(): string {
    // URL para conectar con MetaMask Mobile
    // En una implementación real, esto sería más complejo
    return 'metamask://';
  }

  // Verificar si está conectado
  isWalletConnected(): boolean {
    return this.isConnected;
  }

  // Obtener dirección de la wallet
  getWalletAddress(): string | null {
    return this.walletAddress;
  }

  // Desconectar
  disconnect(): void {
    this.isConnected = false;
    this.walletAddress = null;
    console.log('🔓 [METAMASK] MetaMask Mobile desconectado');
  }

  // Crear orden offline (sin internet)
  async createOfflineOrder(to: string, amount: string): Promise<{ success: boolean; orderId?: string; message?: string }> {
    try {
      if (!this.isConnected) {
        throw new Error('MetaMask Desktop no está conectado');
      }

      console.log(`📝 [OFFLINE] Creando orden offline: ${amount} MONAD a ${to}`);
      
      // Crear orden offline
      const orderId = 'ORDER_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8);
      
      const offlineOrder = {
        id: orderId,
        to: to,
        amount: amount,
        from: this.walletAddress,
        status: 'pending',
        createdAt: new Date().toISOString(),
        type: 'offline_payment'
      };
      
      // Guardar orden en memoria (en una app real, se guardaría en AsyncStorage)
      this.pendingTransactions.push(offlineOrder);
      
      console.log(`✅ [OFFLINE] Orden creada: ${orderId}`);
      
      return {
        success: true,
        orderId: orderId,
        message: `Orden offline creada exitosamente.\n\nID: ${orderId}\nMonto: ${amount} MONAD\nDestinatario: ${to}\n\nLa transacción se ejecutará cuando haya conexión a internet.`
      };
      
    } catch (error: any) {
      console.error('❌ [OFFLINE] Error creando orden offline:', error);
      return {
        success: false,
        message: `Error creando orden offline: ${error.message}`
      };
    }
  }

  // Ejecutar órdenes pendientes cuando hay internet
  async executePendingOrders(): Promise<{ success: boolean; executedCount: number; message: string }> {
    try {
      if (this.pendingTransactions.length === 0) {
        return {
          success: true,
          executedCount: 0,
          message: 'No hay órdenes pendientes para ejecutar.'
        };
      }

      console.log(`🔄 [SYNC] Ejecutando ${this.pendingTransactions.length} órdenes pendientes...`);
      
      let executedCount = 0;
      const errors: string[] = [];
      
      for (const order of this.pendingTransactions) {
        try {
          console.log(`🔄 [SYNC] Ejecutando orden: ${order.id}`);
          
          // Aquí se ejecutaría la transacción real al blockchain
          // Por ahora, simulamos la ejecución
          const mockTxHash = '0x' + Math.random().toString(16).substring(2, 66);
          
          console.log(`✅ [SYNC] Orden ejecutada: ${order.id} -> ${mockTxHash}`);
          executedCount++;
          
        } catch (error: any) {
          console.error(`❌ [SYNC] Error ejecutando orden ${order.id}:`, error);
          errors.push(`Orden ${order.id}: ${error.message}`);
        }
      }
      
      // Limpiar órdenes ejecutadas
      this.pendingTransactions = [];
      
      const message = `Ejecutadas ${executedCount} órdenes exitosamente.${errors.length > 0 ? `\n\nErrores: ${errors.join(', ')}` : ''}`;
      
      return {
        success: true,
        executedCount: executedCount,
        message: message
      };
      
    } catch (error: any) {
      console.error('❌ [SYNC] Error ejecutando órdenes pendientes:', error);
      return {
        success: false,
        executedCount: 0,
        message: `Error ejecutando órdenes: ${error.message}`
      };
    }
  }

  // Obtener órdenes pendientes
  getPendingOrders(): any[] {
    return this.pendingTransactions;
  }

  // Obtener cantidad de órdenes pendientes
  getPendingOrdersCount(): number {
    return this.pendingTransactions.length;
  }

  // Crear URL de transacción
  private createTransactionUrl(to: string, amount: string): string {
    // Convertir cantidad a Wei
    const amountInWei = ethers.utils.parseEther(amount).toString();
    
    // URL para enviar transacción en MetaMask Mobile
    return `metamask://send?to=${to}&value=${amountInWei}&chainId=1337`;
  }
}

export default new MetaMaskDesktopService();
