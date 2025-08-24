import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Servicio para manejar notificaciones de transacciones
 */
export class NotificationService {
  private readonly NOTIFICATIONS_KEY = 'gamPay_notifications';

  /**
   * Guardar notificación de transacción recibida
   */
  static async saveTransactionNotification(recipientAddress: string, amount: number, senderAddress: string, txHash: string): Promise<void> {
    try {
      const notifications = await this.getNotifications();
      
      const notification = {
        id: Date.now().toString(),
        type: 'transaction_received',
        recipientAddress,
        amount,
        senderAddress,
        txHash,
        timestamp: new Date().toISOString(),
        read: false
      };
      
      notifications.unshift(notification);
      await AsyncStorage.setItem('gamPay_notifications', JSON.stringify(notifications));
      
      console.log(`📱 [NOTIFICATION] Notificación guardada para ${recipientAddress}`);
    } catch (error) {
      console.error('❌ [NOTIFICATION] Error guardando notificación:', error);
    }
  }

  /**
   * Obtener todas las notificaciones
   */
  static async getNotifications(): Promise<any[]> {
    try {
      const notificationsJson = await AsyncStorage.getItem('gamPay_notifications');
      return notificationsJson ? JSON.parse(notificationsJson) : [];
    } catch (error) {
      console.error('❌ [NOTIFICATION] Error obteniendo notificaciones:', error);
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
      console.error('❌ [NOTIFICATION] Error obteniendo notificaciones no leídas:', error);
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
        await AsyncStorage.setItem('gamPay_notifications', JSON.stringify(notifications));
      }
    } catch (error) {
      console.error('❌ [NOTIFICATION] Error marcando notificación como leída:', error);
    }
  }

  /**
   * Limpiar todas las notificaciones
   */
  static async clearAllNotifications(): Promise<void> {
    try {
      await AsyncStorage.removeItem('gamPay_notifications');
      console.log('✅ [NOTIFICATION] Todas las notificaciones eliminadas');
    } catch (error) {
      console.error('❌ [NOTIFICATION] Error limpiando notificaciones:', error);
    }
  }

  /**
   * Obtener notificaciones para una dirección específica
   */
  static async getNotificationsForAddress(address: string): Promise<any[]> {
    try {
      const notifications = await this.getNotifications();
      return notifications.filter(n => 
        n.recipientAddress === address || n.senderAddress === address
      );
    } catch (error) {
      console.error('❌ [NOTIFICATION] Error obteniendo notificaciones para dirección:', error);
      return [];
    }
  }

  /**
   * Contar notificaciones no leídas
   */
  static async getUnreadCount(): Promise<number> {
    try {
      const unreadNotifications = await this.getUnreadNotifications();
      return unreadNotifications.length;
    } catch (error) {
      console.error('❌ [NOTIFICATION] Error contando notificaciones no leídas:', error);
      return 0;
    }
  }
}

export default NotificationService;
