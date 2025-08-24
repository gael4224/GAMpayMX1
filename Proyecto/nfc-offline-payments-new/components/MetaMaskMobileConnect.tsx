import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import metaMaskDesktopService from '../services/metaMaskMobileService';

interface MetaMaskDesktopConnectProps {
  onConnect: (walletInfo: any) => void;
  onError: (error: string) => void;
}

const MetaMaskDesktopConnect: React.FC<MetaMaskDesktopConnectProps> = ({ onConnect, onError }) => {
  const [loading, setLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);

  const handleConnectMetaMask = async () => {
    setLoading(true);
    try {
      console.log('🖥️ [CONNECT] Conectando con MetaMask Desktop...');
      
      const result = await metaMaskDesktopService.connectMetaMaskDesktop();
      
      if (result.success && result.walletInfo) {
        setIsConnected(true);
        console.log('✅ [CONNECT] MetaMask Desktop conectado exitosamente');
        
        Alert.alert(
          'MetaMask Desktop Conectado', 
          `MetaMask Desktop conectado exitosamente!\n\nDirección: ${result.walletInfo.address}\n\nAhora puedes crear órdenes offline que se ejecutarán cuando haya internet.`,
          [{ text: 'OK' }]
        );
        
        onConnect(result.walletInfo);
      } else {
        console.error('❌ [CONNECT] Error conectando MetaMask Desktop:', result.message);
        Alert.alert('Error de Conexión', result.message, [{ text: 'OK' }]);
        onError(result.message);
      }
    } catch (error: any) {
      console.error('❌ [CONNECT] Error inesperado:', error);
      Alert.alert('Error Inesperado', `Error conectando MetaMask Desktop: ${error.message}`, [{ text: 'OK' }]);
      onError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = () => {
    metaMaskDesktopService.disconnect();
    setIsConnected(false);
    Alert.alert('Desconectado', 'MetaMask Desktop desconectado exitosamente.', [{ text: 'OK' }]);
  };

  return (
    <View style={styles.container}>
      {!isConnected ? (
        <TouchableOpacity 
          style={[styles.connectButton, loading && styles.buttonDisabled]} 
          onPress={handleConnectMetaMask}
          disabled={loading}
        >
          <Text style={styles.connectButtonText}>
            {loading ? '🖥️ Conectando...' : '🦊 Conectar MetaMask Desktop'}
          </Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity 
          style={styles.disconnectButton} 
          onPress={handleDisconnect}
        >
          <Text style={styles.disconnectButtonText}>
            🔓 Desconectar MetaMask Desktop
          </Text>
        </TouchableOpacity>
      )}
      
      <View style={styles.helpContainer}>
        <Text style={styles.helpText}>
          {!isConnected 
            ? 'Conecta tu MetaMask Desktop para crear órdenes offline'
            : 'MetaMask Desktop conectado. Ya puedes crear órdenes offline.'
          }
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 8,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    marginVertical: 4,
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
    justifyContent: 'center',
  },
  connectButton: {
    backgroundColor: '#F6851B', // Color de MetaMask
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    width: '80%',
    minHeight: 32,
    alignSelf: 'center',
  },
  connectButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  disconnectButton: {
    backgroundColor: '#F44336',
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    width: '80%',
    minHeight: 32,
    alignSelf: 'center',
  },
  disconnectButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  buttonDisabled: {
    backgroundColor: '#666',
    opacity: 0.7,
  },
  helpContainer: {
    width: '100%',
    alignItems: 'center',
    marginTop: 4,
  },
  helpText: {
    color: '#ccc',
    fontSize: 11,
    textAlign: 'center',
    fontStyle: 'italic',
    paddingHorizontal: 8,
  },
});

export default MetaMaskDesktopConnect;
