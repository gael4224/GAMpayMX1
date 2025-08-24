import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

interface QRCodeGeneratorProps {
  walletAddress: string;
  amount: number;
  description?: string;
  onClose: () => void;
}

interface PaymentQRData {
  type: 'offline_payment';
  walletAddress: string;
  amount: number;
  description: string;
  timestamp: number;
  network: string;
}

const QRCodeGenerator: React.FC<QRCodeGeneratorProps> = ({
  walletAddress,
  amount,
  description = '',
  onClose
}) => {
  // Crear datos para el QR
  const paymentData: PaymentQRData = {
    type: 'offline_payment',
    walletAddress: walletAddress,
    amount: amount,
    description: description,
    timestamp: Date.now(),
    network: 'Monad Testnet'
  };

  const qrData = JSON.stringify(paymentData);

  const handleCopyData = () => {
    // En React Native, podrías usar Clipboard
    Alert.alert('Datos del Pago', `Dirección: ${walletAddress}\nMonto: ${amount} MONAD\nDescripción: ${description}`);
  };

  return (
    <View style={styles.container}>
      <View style={styles.modal}>
        <Text style={styles.title}>📱 Código QR para Pago Offline</Text>
        
        <View style={styles.qrContainer}>
          <QRCode
            value={qrData}
            size={250}
            color="black"
            backgroundColor="white"
            logoSize={30}
            logoBackgroundColor="white"
          />
        </View>

        <View style={styles.infoContainer}>
          <Text style={styles.infoLabel}>Dirección:</Text>
          <Text style={styles.infoValue} numberOfLines={2}>
            {walletAddress}
          </Text>
          
          <Text style={styles.infoLabel}>Monto:</Text>
          <Text style={styles.infoValue}>
            {amount} MONAD
          </Text>
          
          {description && (
            <>
              <Text style={styles.infoLabel}>Descripción:</Text>
              <Text style={styles.infoValue}>
                {description}
              </Text>
            </>
          )}
          
          <Text style={styles.infoLabel}>Red:</Text>
          <Text style={styles.infoValue}>
            Monad Testnet
          </Text>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.copyButton} onPress={handleCopyData}>
            <Text style={styles.copyButtonText}>📋 Copiar Datos</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>Cerrar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modal: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 25,
    width: '90%',
    maxWidth: 350,
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 20,
  },
  qrContainer: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoContainer: {
    width: '100%',
    marginBottom: 20,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginTop: 10,
  },
  infoValue: {
    fontSize: 14,
    color: '#333',
    marginTop: 2,
    marginBottom: 5,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  copyButton: {
    flex: 1,
    backgroundColor: '#1976d2',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  copyButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  closeButton: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default QRCodeGenerator;
