import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

interface WalletStatusProps {
  address: string;
  isConnected: boolean;
  balance: string;
  network: string;
  onRefresh?: () => void;
}

const WalletStatus: React.FC<WalletStatusProps> = ({ 
  address, 
  isConnected, 
  balance, 
  network, 
  onRefresh 
}) => {
  const formatAddress = (addr: string) => {
    if (addr.length > 10) {
      return `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;
    }
    return addr;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Estado de Wallet</Text>
        {onRefresh && (
          <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
            <Text style={styles.refreshText}>🔄</Text>
          </TouchableOpacity>
        )}
      </View>
      
      <View style={styles.statusContainer}>
        <View style={styles.statusRow}>
          <Text style={styles.label}>Conexión:</Text>
          <View style={[styles.statusIndicator, { backgroundColor: isConnected ? '#4CAF50' : '#F44336' }]}>
            <Text style={styles.statusText}>
              {isConnected ? '✅ Conectada' : '❌ Desconectada'}
            </Text>
          </View>
        </View>
        
        <View style={styles.statusRow}>
          <Text style={styles.label}>Dirección:</Text>
          <Text style={styles.value}>{formatAddress(address)}</Text>
        </View>
        
        <View style={styles.statusRow}>
          <Text style={styles.label}>Red:</Text>
          <Text style={styles.value}>{network}</Text>
        </View>
        
        <View style={styles.statusRow}>
          <Text style={styles.label}>Saldo MONAD:</Text>
          <Text style={[styles.value, styles.balance]}>
            {isNaN(parseFloat(balance)) ? '0.000000' : parseFloat(balance).toFixed(6)} MONAD
          </Text>
        </View>
      </View>
      
      {!isConnected && (
        <View style={styles.warningContainer}>
          <Text style={styles.warningText}>
            ⚠️ La wallet no está conectada correctamente. Verifica la dirección.
          </Text>
          {onRefresh && (
            <TouchableOpacity 
              style={styles.reconnectButton} 
              onPress={onRefresh}
            >
              <Text style={styles.reconnectButtonText}>🔄 Reconectar</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  refreshButton: {
    padding: 8,
  },
  refreshText: {
    fontSize: 20,
  },
  statusContainer: {
    gap: 8,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 14,
    color: '#ccc',
    fontWeight: '500',
  },
  value: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '600',
  },
  balance: {
    color: '#4CAF50',
    fontSize: 16,
  },
  statusIndicator: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: 'bold',
  },
  warningContainer: {
    backgroundColor: '#FF5722',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  warningText: {
    color: '#fff',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 8,
  },
  reconnectButton: {
    backgroundColor: '#4CAF50',
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  reconnectButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default WalletStatus;
