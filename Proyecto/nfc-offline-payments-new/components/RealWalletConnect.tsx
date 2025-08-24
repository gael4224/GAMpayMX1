import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Modal } from 'react-native';
import { ethers } from 'ethers';
import walletService from '../services/walletService';

interface RealWalletConnectProps {
  onConnect: (walletInfo: any) => void;
  onError: (error: string) => void;
}

const RealWalletConnect: React.FC<RealWalletConnectProps> = ({ onConnect, onError }) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [privateKey, setPrivateKey] = useState('');
  const [loading, setLoading] = useState(false);

  const handleConnectRealWallet = async () => {
    if (!privateKey.trim()) {
      Alert.alert('Error', 'Por favor ingresa tu clave privada');
      return;
    }

    if (!privateKey.startsWith('0x')) {
      Alert.alert('Error', 'La clave privada debe comenzar con 0x');
      return;
    }

    setLoading(true);
    try {
      console.log('🔐 [REAL] Conectando wallet real...');
      
      // Validar la clave privada
      let wallet;
      try {
        wallet = new ethers.Wallet(privateKey);
        console.log(`✅ [REAL] Clave privada válida para: ${wallet.address}`);
      } catch (error) {
        throw new Error('Clave privada inválida');
      }

      // Conectar el provider primero
      const connectResult = await walletService.connectWallet(wallet.address);
      if (!connectResult.success) {
        throw new Error(connectResult.message);
      }

      // Crear signer con tu clave privada
      const provider = walletService.getProvider();
      if (!provider) {
        throw new Error('Provider no inicializado');
      }

      // Crear signer con tu wallet real
      const signer = new ethers.Wallet(privateKey, provider);
      
      // Verificar que esté en Monad Testnet
      const network = await provider.getNetwork();
      console.log(`🌐 [REAL] Red detectada: ${network.name} (ChainID: ${network.chainId})`);
      
      // Monad Testnet tiene chainId 1337, pero también puede ser 1338 o 1339 en algunos casos
      if (network.chainId !== 1337 && network.chainId !== 1338 && network.chainId !== 1339) {
        console.warn('⚠️ [REAL] No estás en Monad Testnet. Asegúrate de estar en la red correcta.');
      }

      // Verificar saldo
      const balance = await provider.getBalance(wallet.address);
      const formattedBalance = ethers.utils.formatEther(balance);
      console.log(`💰 [REAL] Saldo de tu wallet: ${formattedBalance} MONAD`);

      if (parseFloat(formattedBalance) < 0.001) {
        Alert.alert(
          'Saldo Insuficiente', 
          `Tu wallet tiene ${formattedBalance} MONAD. Necesitas más MONAD para hacer transacciones.`,
          [{ text: 'OK' }]
        );
      }

      // Guardar el signer en el servicio
      (walletService as any).signer = signer;

      setModalVisible(false);
      setPrivateKey('');

      Alert.alert(
        'Wallet Conectada', 
        `Tu wallet real ha sido conectada exitosamente!\n\nDirección: ${wallet.address}\nSaldo: ${formattedBalance} MONAD`,
        [{ text: 'OK' }]
      );

      onConnect({
        address: wallet.address,
        isConnected: true,
        balance: formattedBalance
      });

    } catch (error: any) {
      console.error('❌ [REAL] Error conectando wallet real:', error);
      Alert.alert('Error', `Error conectando wallet: ${error.message}`);
      onError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity 
        style={styles.connectButton} 
        onPress={() => setModalVisible(true)}
      >
        <Text style={styles.connectButtonText}>
          🔐 Conectar Mi Wallet Real
        </Text>
      </TouchableOpacity>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Conectar Tu Wallet Real</Text>
            
            <Text style={styles.modalSubtitle}>
              Ingresa tu clave privada para conectar tu wallet de Monad Testnet
            </Text>

            <TextInput
              style={styles.input}
              placeholder="0x..."
              placeholderTextColor="#999"
              value={privateKey}
              onChangeText={setPrivateKey}
              secureTextEntry={true}
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Text style={styles.warning}>
              ⚠️ IMPORTANTE: Solo usa esta función en desarrollo. Nunca compartas tu clave privada.
            </Text>

            <View style={styles.buttonContainer}>
              <TouchableOpacity 
                style={[styles.button, styles.cancelButton]} 
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.button, styles.connectButton, loading && styles.buttonDisabled]} 
                onPress={handleConnectRealWallet}
                disabled={loading}
              >
                <Text style={styles.connectButtonText}>
                  {loading ? 'Conectando...' : 'Conectar'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
  },
  connectButton: {
    backgroundColor: '#2196F3',
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 32,
    width: '80%',
    alignSelf: 'center',
  },
  connectButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 25,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 10,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 15,
    color: '#333',
    backgroundColor: '#f9f9f9',
  },
  warning: {
    fontSize: 12,
    color: '#f44336',
    textAlign: 'center',
    marginBottom: 20,
    fontStyle: 'italic',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  button: {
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
  connectButton: {
    backgroundColor: '#4CAF50',
  },
  connectButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  buttonDisabled: {
    backgroundColor: '#666',
    opacity: 0.7,
  },
});

export default RealWalletConnect;
