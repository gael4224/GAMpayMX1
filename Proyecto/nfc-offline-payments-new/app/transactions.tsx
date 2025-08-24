import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, ScrollView, TextInput, Alert } from 'react-native';
import { router } from 'expo-router';
import authService from '../services/authService';
import walletService from '../services/walletService';
import BluetoothSyncService from '../services/bluetoothSync';
import { nfcPay, gaslessTx } from '../api';
import WalletInfo from '../components/WalletInfo';
import WalletStatus from '../components/WalletStatus';
import WalletConnectButton from '../components/WalletConnectButton';
import RealWalletConnect from '../components/RealWalletConnect';
import MetaMaskDesktopConnect from '../components/MetaMaskMobileConnect';



interface Transaction {
  id: string;
  type: 'send' | 'receive';
  amount: number;
  recipient: string;
  date: string;
  status: 'completed' | 'pending' | 'failed';
}

export default function Transactions() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [balance, setBalance] = useState(0);
  const [ethBalance, setEthBalance] = useState('');
  const [showSendModal, setShowSendModal] = useState(false);


  const [amount, setAmount] = useState('');
  const [recipient, setRecipient] = useState('');
  const [loading, setLoading] = useState(false);

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [walletConnected, setWalletConnected] = useState(false);
  const [network, setNetwork] = useState('Monad Testnet');
  const [syncLoading, setSyncLoading] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [realWalletConnected, setRealWalletConnected] = useState(false);
  const [offlineOrdersCount, setOfflineOrdersCount] = useState(0);

  // Cargar usuario actual al montar el componente
  useEffect(() => {
    loadCurrentUser();
  }, []);

  // Verificar transacciones pendientes periódicamente
  useEffect(() => {
    checkPendingTransactions();
    const interval = setInterval(checkPendingTransactions, 30000); // Cada 30 segundos
    return () => clearInterval(interval);
  }, [currentUser]);

  // Cargar contador de órdenes offline al inicio
  useEffect(() => {
    const loadOfflineOrdersCount = () => {
      try {
        const metaMaskService = require('../services/metaMaskMobileService').default;
        const pendingCount = metaMaskService.getPendingOrdersCount();
        setOfflineOrdersCount(pendingCount);
      } catch (error) {
        console.log('No hay órdenes offline pendientes');
        setOfflineOrdersCount(0);
      }
    };
    
    loadOfflineOrdersCount();
  }, []);

  const loadCurrentUser = async () => {
    const user = await authService.getCurrentUser();
    if (user) {
      setCurrentUser(user);
      setBalance(user.balance);
      
      // Conectar wallet y obtener datos reales
      try {
        console.log('🔄 Iniciando conexión a wallet...');
        const walletResult = await walletService.connectWallet(user.wallet);
        
        if (walletResult.success && walletResult.walletInfo) {
          setEthBalance(walletResult.walletInfo.balance);
          setNetwork(walletResult.walletInfo.network);
          setWalletConnected(true);
          console.log('✅ Wallet conectada correctamente:', walletResult.message);
        } else {
          setWalletConnected(false);
          setEthBalance('0');
          console.log('❌ Error al conectar wallet:', walletResult.message);
        }
      } catch (error) {
        console.log('Error al conectar wallet:', error);
        setWalletConnected(false);
        setEthBalance('0');
      }
      
      const userTransactions = await authService.getUserTransactions(user.id);
      setTransactions(userTransactions);
    } else {
      // Si no hay usuario, redirigir al login
      router.push('/');
    }
  };



  const handleSendPayment = async () => {
    if (!amount || !recipient) {
      Alert.alert('Error', 'Por favor completa todos los campos');
      return;
    }

    // Verificar que la dirección del destinatario sea válida
    if (!walletService.isValidAddress(recipient)) {
      Alert.alert('Error', 'Dirección de destinatario inválida');
      return;
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      Alert.alert('Error', 'Por favor ingresa un monto válido');
      return;
    }

    if (amountNum > balance) {
      Alert.alert('Error', 'Saldo insuficiente');
      return;
    }

    setLoading(true);
    try {
      console.log('📶 [BLUETOOTH] Iniciando pago offline por Bluetooth...');
      
      // Verificar si hay una wallet real conectada
      if (!realWalletConnected) {
        Alert.alert(
          'Wallet No Conectada', 
          'Necesitas conectar tu MetaMask Desktop para crear órdenes offline.\n\nToca "Conectar MetaMask Desktop" primero.',
          [{ text: 'OK' }]
        );
        return;
      }
      
      // Crear orden offline (sin internet)
      console.log('📝 [OFFLINE] Creando orden offline...');
      
      const metaMaskService = require('../services/metaMaskMobileService').default;
      const orderResult = await metaMaskService.createOfflineOrder(recipient, amountNum.toString());
      
      if (!orderResult.success) {
        throw new Error(orderResult.message);
      }
      
      // Crear transacción offline
      const offlineTransaction = {
        id: orderResult.orderId!,
        type: 'send',
        amount: amountNum,
        recipient: recipient,
        sender: currentUser.wallet,
        status: 'pending',
        orderId: orderResult.orderId!,
        method: 'offline',
        timestamp: new Date().toISOString(),
        description: `Orden offline a ${recipient.substring(0, 8)}...`
      };
      
      // Guardar transacción offline
      await authService.addTransaction(currentUser.id, offlineTransaction);
      
      // No actualizar saldo hasta que se ejecute la orden
      // setBalance(balance - amountNum);
      
      // Recargar transacciones
      const userTransactions = await authService.getUserTransactions(currentUser.id);
      setTransactions(userTransactions);
      
      // Actualizar contador de órdenes pendientes
      const pendingCount = metaMaskService.getPendingOrdersCount();
      setOfflineOrdersCount(pendingCount);
      
      Alert.alert(
        '📝 Orden Offline Creada', 
        orderResult.message
      );
      setShowSendModal(false);
      setAmount('');
      setRecipient('');
      
    } catch (error) {
      console.error('❌ [BLUETOOTH] Error al enviar pago offline:', error);
      
      // Mostrar mensaje más específico
      let errorMessage = 'Error al enviar la transacción.';
      
      if (error.message && error.message.includes('insufficient balance')) {
        errorMessage = 'Saldo insuficiente en tu wallet. Verifica que tengas MONAD suficientes.';
      } else if (error.message && error.message.includes('Wallet no conectada')) {
        errorMessage = 'Wallet no conectada. Conecta tu wallet real primero.';
      } else if (error.message) {
        errorMessage = `Error: ${error.message}`;
      }
      
      Alert.alert('Error de Transacción', errorMessage);
    } finally {
      setLoading(false);
    }
  };





  const checkPendingTransactions = async () => {
    if (!currentUser) return;
    
    try {
      const count = await BluetoothSyncService.getPendingTransactionsCount();
      setPendingCount(count);
      console.log(`📊 [TRANSACTIONS] ${count} transacciones pendientes encontradas`);
    } catch (error) {
      console.error('❌ [TRANSACTIONS] Error verificando transacciones pendientes:', error);
    }
  };



  const handleSyncOfflineOrders = async () => {
    if (!currentUser) return;
    
    setSyncLoading(true);
    try {
      console.log('🔄 [OFFLINE] Iniciando sincronización de órdenes offline...');
      
      const metaMaskService = require('../services/metaMaskMobileService').default;
      const result = await metaMaskService.executePendingOrders();
      
      if (result.success) {
        Alert.alert(
          'Sincronización Completada',
          result.message
        );
        
        // Recargar datos
        await loadCurrentUser();
        await checkPendingTransactions();
        
        // Actualizar contador de órdenes pendientes
        const pendingCount = metaMaskService.getPendingOrdersCount();
        setOfflineOrdersCount(pendingCount);
      } else {
        Alert.alert(
          'Error en Sincronización',
          result.message
        );
      }
    } catch (error) {
      console.error('❌ [OFFLINE] Error en sincronización:', error);
      Alert.alert('Error', 'Error al sincronizar órdenes offline');
    } finally {
      setSyncLoading(false);
    }
  };

  const handleSyncTransactions = async () => {
    if (!currentUser) return;
    
    setSyncLoading(true);
    try {
      console.log('🔄 [TRANSACTIONS] Iniciando sincronización...');
      
      const result = await BluetoothSyncService.syncPendingTransactions();
      
      if (result.success) {
        Alert.alert(
          'Sincronización Completada',
          `${result.syncedCount} transacciones sincronizadas exitosamente.\n\n${result.errors.length > 0 ? `Errores: ${result.errors.join(', ')}` : ''}`
        );
        
        // Recargar datos
        await loadCurrentUser();
        await checkPendingTransactions();
      } else {
        Alert.alert(
          'Error en Sincronización',
          `No se pudieron sincronizar las transacciones.\n\nErrores: ${result.errors.join(', ')}`
        );
      }
    } catch (error) {
      console.error('❌ [TRANSACTIONS] Error en sincronización:', error);
      Alert.alert('Error', 'Error al sincronizar transacciones');
    } finally {
      setSyncLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      console.log('🔄 [TRANSACTIONS] Iniciando logout...');
      
      // Limpiar estado local
      setCurrentUser(null);
      setBalance(0);
      setEthBalance('0');
      setWalletConnected(false);
      setTransactions([]);
      setPendingCount(0);
      
      // Desconectar wallet y limpiar caché
      walletService.disconnectWallet();
      await authService.logout();
      
      console.log('✅ [TRANSACTIONS] Logout completado, redirigiendo...');
      router.push('/');
    } catch (error) {
      console.error('❌ [TRANSACTIONS] Error en logout:', error);
      // Redirigir de todas formas
      router.push('/');
    }
  };

  const formatCurrency = (value: number) => {
    return `$${value.toFixed(2)}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return '#4caf50';
      case 'pending': return '#ff9800';
      case 'failed': return '#f44336';
      default: return '#9e9e9e';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed': return 'Completado';
      case 'pending': return 'Pendiente';
      case 'failed': return 'Fallido';
      default: return 'Desconocido';
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>

        <View style={styles.headerTop}>
          <Text style={styles.welcomeText}>
            ¡Hola, {currentUser?.nombre || 'Usuario'}!
          </Text>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
            <Text style={styles.logoutText}>Cerrar sesión</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.balanceContainer}>
          <Text style={styles.balanceLabel}>Saldo disponible</Text>
          <Text style={styles.balanceAmount}>{formatCurrency(balance)}</Text>
          <View style={styles.buttonRow}>
            <TouchableOpacity 
              style={styles.refreshButton} 
              onPress={loadCurrentUser}
            >
              <Text style={styles.refreshButtonText}>🔄 Actualizar</Text>
            </TouchableOpacity>
            
            {pendingCount > 0 && (
              <TouchableOpacity 
                style={[styles.syncButton, syncLoading && styles.buttonDisabled]} 
                onPress={handleSyncTransactions}
                disabled={syncLoading}
              >
                <Text style={styles.syncButtonText}>
                  {syncLoading ? '🔄 Sincronizando...' : `📶 Sincronizar (${pendingCount})`}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
        
        {currentUser && (
          <>
            <WalletInfo 
              address={currentUser.wallet}
              network="Monad Testnet"
              balance={balance}
              ethBalance={ethBalance}
            />
            
            <WalletStatus
              address={currentUser.wallet}
              isConnected={walletConnected}
              balance={ethBalance}
              network={network}
              onRefresh={loadCurrentUser}
            />
          </>
        )}
      </View>

      {/* Scrollable Content */}
      <ScrollView 
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={true}
        bounces={true}
      >
        {/* Action Buttons */}
        <View style={styles.actionButtons}>
        <WalletConnectButton 
          onConnect={(signerInfo) => {
            console.log('✅ Wallet conectada para transacciones:', signerInfo);
            Alert.alert('Éxito', 'Wallet conectada. Ya puedes enviar transacciones.');
          }}
          onError={(error) => {
            console.error('❌ Error conectando wallet:', error);
            Alert.alert('Error', `Error conectando wallet: ${error}`);
          }}
        />
        
        <MetaMaskDesktopConnect 
          onConnect={(walletInfo) => {
            console.log('✅ MetaMask Desktop conectado:', walletInfo);
            setRealWalletConnected(true);
            
            // Obtener contador de órdenes pendientes
            const metaMaskService = require('../services/metaMaskMobileService').default;
            const pendingCount = metaMaskService.getPendingOrdersCount();
            setOfflineOrdersCount(pendingCount);
            
            Alert.alert('Éxito', `MetaMask Desktop conectado!\n\nDirección: ${walletInfo.address}\n\nYa puedes crear órdenes offline que se ejecutarán cuando haya internet.`);
          }}
          onError={(error) => {
            console.error('❌ Error conectando MetaMask Desktop:', error);
            setRealWalletConnected(false);
            Alert.alert('Error', `Error conectando MetaMask Desktop: ${error}`);
          }}
        />
        
        <TouchableOpacity 
          style={[styles.actionButton, !realWalletConnected && styles.buttonDisabled]} 
          onPress={() => setShowSendModal(true)}
          disabled={!realWalletConnected}
        >
          <Text style={styles.actionButtonText}>
            {realWalletConnected ? '💸 Enviar Transacción' : '🔒 Conecta MetaMask Primero'}
          </Text>
        </TouchableOpacity>
        

        
        <TouchableOpacity 
          style={[styles.actionButton, styles.receivedButton]} 
          onPress={() => router.push('/received-payments')}
        >
          <Text style={styles.actionButtonText}>💰 Pagos Recibidos</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.actionButton, styles.syncButton]} 
          onPress={handleSyncOfflineOrders}
        >
          <Text style={styles.actionButtonText}>
            🔄 Sincronizar Órdenes ({offlineOrdersCount})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Transactions List */}
      <View style={styles.transactionsContainer}>
        <Text style={styles.sectionTitle}>Transacciones Recientes</Text>
        <View style={styles.transactionsList}>
          {transactions.map((transaction) => (
            <View key={transaction.id} style={styles.transactionItem}>
              <View style={styles.transactionLeft}>
                <View style={[
                  styles.transactionIcon, 
                  { backgroundColor: transaction.type === 'send' ? '#ff5722' : '#4caf50' }
                ]}>
                  <Text style={styles.transactionIconText}>
                    {transaction.type === 'send' ? '→' : '←'}
                  </Text>
                </View>
                <View style={styles.transactionInfo}>
                  <Text style={styles.transactionRecipient}>{transaction.recipient}</Text>
                  <Text style={styles.transactionDate}>{transaction.date}</Text>
                </View>
              </View>
              <View style={styles.transactionRight}>
                <Text style={[
                  styles.transactionAmount,
                  { color: transaction.type === 'send' ? '#ff5722' : '#4caf50' }
                ]}>
                  {transaction.type === 'send' ? '-' : '+'}{formatCurrency(transaction.amount)}
                </Text>
                <Text style={[
                  styles.transactionStatus,
                  { color: getStatusColor(transaction.status) }
                ]}>
                  {getStatusText(transaction.status)}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>

      {/* Send Payment Modal */}
      {showSendModal && (
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>💸 Enviar Transacción</Text>

            
            <TextInput
              style={styles.modalInput}
              placeholder="Monto"
              placeholderTextColor="#666"
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
            />
            
            <TextInput
              style={styles.modalInput}
              placeholder="Destinatario"
              placeholderTextColor="#666"
              value={recipient}
              onChangeText={setRecipient}
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]} 
                onPress={() => setShowSendModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.modalButton, styles.sendButton, loading && styles.buttonDisabled]} 
                onPress={handleSendPayment}
                disabled={loading}
              >
                <Text style={styles.sendButtonText}>
                  {loading ? '💸 Enviando...' : '💸 Enviar Transacción'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}






    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  header: {
    backgroundColor: '#2e7d32',
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: 20,
  },

  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  welcomeText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  logoutButton: {
    padding: 8,
  },
  logoutText: {
    color: '#cce3c6',
    fontSize: 14,
  },
  balanceContainer: {
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 16,
    color: '#cce3c6',
    marginBottom: 5,
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  refreshButton: {
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
  },
  refreshButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  syncButton: {
    padding: 8,
    backgroundColor: '#ff9800',
    borderRadius: 20,
  },
  syncButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  receivedButton: {
    backgroundColor: '#4caf50',
    width: '90%',
  },
  syncButton: {
    backgroundColor: '#2196F3',
    width: '90%',
  },
  actionButtons: {
    flexDirection: 'column',
    padding: 15,
    gap: 8,
    alignItems: 'center',
  },
  actionButton: {
    width: '90%',
    backgroundColor: '#43a047',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 45,
  },

  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  transactionsContainer: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  transactionsList: {
    minHeight: 200,
  },
  transactionItem: {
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
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 15,
  },
  transactionIconText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  transactionInfo: {
    flex: 1,
  },
  transactionRecipient: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  transactionDate: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  transactionStatus: {
    fontSize: 12,
    marginTop: 2,
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 25,
    width: '85%',
    maxWidth: 350,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 20,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 15,
    color: '#333',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 45,
  },
  cancelButton: {
    backgroundColor: '#f5f5f5',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  sendButton: {
    backgroundColor: '#43a047',
  },
  sendButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },


  modalSubtitle: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginBottom: 15,
    fontStyle: 'italic',
  },
  buttonDisabled: {
    backgroundColor: '#666',
    opacity: 0.7,
  },
});
