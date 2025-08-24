import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, RefreshControl } from 'react-native';
import { router } from 'expo-router';
import RecipientNotificationService from '../services/recipientNotification';
import authService from '../services/authService';

interface ReceivedPayment {
  id: string;
  from: string;
  to: string;
  amount: number;
  txHash: string;
  timestamp: string;
  description?: string;
  read: boolean;
  createdAt: string;
}

function ReceivedPayments() {
  const [payments, setPayments] = useState<ReceivedPayment[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalReceived: 0,
    totalPayments: 0,
    lastPaymentDate: ''
  });

  // Cargar pagos recibidos al montar el componente
  useEffect(() => {
    loadReceivedPayments();
    setupWalletAddress();
  }, []);

  const setupWalletAddress = async () => {
    try {
      const currentUser = await authService.getCurrentUser();
      if (currentUser?.wallet) {
        await RecipientNotificationService.saveWalletAddress(currentUser.wallet);
        console.log('✅ [RECEIVED] Wallet address configurada');
      }
    } catch (error) {
      console.error('❌ [RECEIVED] Error configurando wallet address:', error);
    }
  };

  const loadReceivedPayments = async () => {
    setLoading(true);
    try {
      const notifications = await RecipientNotificationService.getNotifications();
      const receivedPayments = notifications.filter(n => n.type === 'payment_received');
      setPayments(receivedPayments);

      // Cargar estadísticas
      const paymentStats = await RecipientNotificationService.getPaymentStats();
      setStats(paymentStats);

      console.log(`📊 [RECEIVED] ${receivedPayments.length} pagos cargados`);
    } catch (error) {
      console.error('❌ [RECEIVED] Error cargando pagos:', error);
      Alert.alert('Error', 'Error al cargar los pagos recibidos');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadReceivedPayments();
    setRefreshing(false);
  };

  const scanBlockchain = async () => {
    setLoading(true);
    try {
      console.log('🔍 [RECEIVED] Escaneando blockchain...');
      
      const result = await RecipientNotificationService.scanBlockchainForPayments();
      
      if (result.success && result.newPayments > 0) {
        Alert.alert(
          'Nuevos Pagos Encontrados',
          `Se encontraron ${result.newPayments} nuevos pagos en el blockchain.`
        );
        await loadReceivedPayments(); // Recargar lista
      } else if (result.newPayments === 0) {
        Alert.alert('Sin Nuevos Pagos', 'No se encontraron nuevos pagos en el blockchain.');
      } else {
        Alert.alert('Error', result.message || 'Error al escanear blockchain');
      }
    } catch (error) {
      console.error('❌ [RECEIVED] Error escaneando blockchain:', error);
      Alert.alert('Error', 'Error al escanear el blockchain');
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (paymentId: string) => {
    try {
      await RecipientNotificationService.markAsRead(paymentId);
      await loadReceivedPayments(); // Recargar para actualizar UI
    } catch (error) {
      console.error('❌ [RECEIVED] Error marcando como leído:', error);
    }
  };

  const clearAllNotifications = async () => {
    Alert.alert(
      'Limpiar Notificaciones',
      '¿Estás seguro de que quieres eliminar todas las notificaciones?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await RecipientNotificationService.clearAllNotifications();
              setPayments([]);
              setStats({ totalReceived: 0, totalPayments: 0, lastPaymentDate: '' });
              Alert.alert('Éxito', 'Todas las notificaciones han sido eliminadas');
            } catch (error) {
              console.error('❌ [RECEIVED] Error limpiando notificaciones:', error);
              Alert.alert('Error', 'Error al eliminar las notificaciones');
            }
          }
        }
      ]
    );
  };

  const formatCurrency = (value: number) => {
    return `$${value.toFixed(2)}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const shortenAddress = (address: string) => {
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Pagos Recibidos</Text>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backButtonText}>← Volver</Text>
          </TouchableOpacity>
        </View>

        {/* Estadísticas */}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Total Recibido</Text>
            <Text style={styles.statValue}>{formatCurrency(stats.totalReceived)}</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Pagos Totales</Text>
            <Text style={styles.statValue}>{stats.totalPayments}</Text>
          </View>
        </View>

        {/* Botones de acción */}
        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={[styles.actionButton, styles.scanButton]} 
            onPress={scanBlockchain}
            disabled={loading}
          >
            <Text style={styles.actionButtonText}>
              {loading ? '🔍 Escaneando...' : '🔍 Escanear Blockchain'}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.actionButton, styles.clearButton]} 
            onPress={clearAllNotifications}
          >
            <Text style={styles.actionButtonText}>🗑️ Limpiar Todo</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Lista de pagos */}
      <ScrollView 
        style={styles.paymentsList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {payments.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateIcon}>💰</Text>
            <Text style={styles.emptyStateTitle}>No hay pagos recibidos</Text>
            <Text style={styles.emptyStateText}>
              Los pagos que recibas aparecerán aquí automáticamente
            </Text>
            <TouchableOpacity 
              style={styles.scanButton} 
              onPress={scanBlockchain}
            >
              <Text style={styles.scanButtonText}>🔍 Escanear Blockchain</Text>
            </TouchableOpacity>
          </View>
        ) : (
          payments.map((payment) => (
            <View key={payment.id} style={[
              styles.paymentItem,
              !payment.read && styles.unreadPayment
            ]}>
              <View style={styles.paymentLeft}>
                <View style={styles.paymentIcon}>
                  <Text style={styles.paymentIconText}>💰</Text>
                </View>
                <View style={styles.paymentInfo}>
                  <Text style={styles.paymentFrom}>
                    De: {shortenAddress(payment.from)}
                  </Text>
                  <Text style={styles.paymentDate}>
                    {formatDate(payment.timestamp)}
                  </Text>
                  {payment.description && (
                    <Text style={styles.paymentDescription}>
                      {payment.description}
                    </Text>
                  )}
                </View>
              </View>
              
              <View style={styles.paymentRight}>
                <Text style={styles.paymentAmount}>
                  +{formatCurrency(payment.amount)}
                </Text>
                {!payment.read && (
                  <TouchableOpacity 
                    style={styles.readButton}
                    onPress={() => markAsRead(payment.id)}
                  >
                    <Text style={styles.readButtonText}>Marcar leído</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#2e7d32',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    color: '#cce3c6',
    fontSize: 16,
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 14,
    color: '#cce3c6',
    marginBottom: 5,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  scanButton: {
    backgroundColor: '#ff9800',
  },
  clearButton: {
    backgroundColor: '#f44336',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  paymentsList: {
    flex: 1,
    padding: 20,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateIcon: {
    fontSize: 64,
    marginBottom: 20,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  scanButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  paymentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  unreadPayment: {
    borderLeftWidth: 4,
    borderLeftColor: '#2e7d32',
    backgroundColor: '#f8f9fa',
  },
  paymentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  paymentIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#4caf50',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 15,
  },
  paymentIconText: {
    fontSize: 20,
  },
  paymentInfo: {
    flex: 1,
  },
  paymentFrom: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  paymentDate: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  paymentDescription: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
    fontStyle: 'italic',
  },
  paymentRight: {
    alignItems: 'flex-end',
  },
  paymentAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4caf50',
  },
  readButton: {
    marginTop: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#2e7d32',
    borderRadius: 12,
  },
  readButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});

export default ReceivedPayments;
