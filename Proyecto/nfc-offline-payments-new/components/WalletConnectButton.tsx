import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import walletService from '../services/walletService';

interface WalletConnectButtonProps {
  onConnect?: (signerInfo: any) => void;
  onError?: (error: string) => void;
}

const WalletConnectButton: React.FC<WalletConnectButtonProps> = ({ 
  onConnect, 
  onError 
}) => {
  const [loading, setLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);

  const handleConnectWallet = async () => {
    setLoading(true);
    try {
      console.log('🔐 [CONNECT] Iniciando conexión de wallet...');
      
      // Conectar signer para transacciones
      const result = await walletService.connectSignerForTransactions();
      
      if (result.success && result.signerInfo) {
        setIsConnected(true);
        console.log('✅ [CONNECT] Signer conectado exitosamente');
        
        Alert.alert(
          'Signer Conectado',
          `Signer conectado exitosamente\nDirección: ${result.signerInfo.address}\n\nYa puedes enviar transacciones reales.`,
          [{ text: 'OK' }]
        );
        
        if (onConnect) {
          onConnect(result.signerInfo);
        }
      } else {
        console.error('❌ [CONNECT] Error conectando signer:', result.message);
        
        Alert.alert(
          'Error de Conexión',
          `No se pudo conectar el signer: ${result.message}`,
          [{ text: 'OK' }]
        );
        
        if (onError) {
          onError(result.message);
        }
      }
      
    } catch (error: any) {
      console.error('❌ [CONNECT] Error inesperado:', error);
      
      Alert.alert(
        'Error Inesperado',
        `Error conectando wallet: ${error.message}`,
        [{ text: 'OK' }]
      );
      
      if (onError) {
        onError(error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnectWallet = () => {
    setIsConnected(false);
    walletService.disconnectWallet();
    
    Alert.alert(
      'Wallet Desconectada',
      'La wallet ha sido desconectada exitosamente.',
      [{ text: 'OK' }]
    );
  };

  return (
    <View style={styles.container}>
      {!isConnected ? (
        <TouchableOpacity 
          style={[styles.connectButton, loading && styles.buttonDisabled]} 
          onPress={handleConnectWallet}
          disabled={loading}
        >
          <Text style={styles.connectButtonText}>
            {loading ? '🔐 Conectando...' : '🔐 Conectar Signer'}
          </Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity 
          style={styles.disconnectButton} 
          onPress={handleDisconnectWallet}
        >
          <Text style={styles.disconnectButtonText}>
            🔓 Desconectar Wallet
          </Text>
        </TouchableOpacity>
      )}
      
      <View style={styles.helpContainer}>
        <Text style={styles.helpText}>
          {!isConnected 
            ? 'Conecta el signer para poder enviar transacciones reales'
            : 'Signer conectado. Ya puedes enviar transacciones reales.'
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
    backgroundColor: '#4CAF50',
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

export default WalletConnectButton;
