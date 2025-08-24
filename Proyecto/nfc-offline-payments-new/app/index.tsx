import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, Alert } from 'react-native';
import { router } from 'expo-router';
import authService from '../services/authService';

export default function Page() {
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [wallet, setWallet] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!usuario || !password || !wallet) {
      Alert.alert('Error', 'Por favor completa todos los campos');
      return;
    }

    setLoading(true);
    try {
      Alert.alert('Conectando', 'Conectando a la blockchain y obteniendo datos reales...');
      
      const result = await authService.login({ usuario, password, wallet });
      
      if (result.success) {
        Alert.alert('Éxito', result.message, [
          { text: 'OK', onPress: () => router.push('/transactions') }
        ]);
      } else {
        Alert.alert('Error', result.message);
      }
    } catch (error) {
      console.error('Login error:', error);
      Alert.alert('Error', 'Error al conectar con la blockchain. Verifica tu conexión a internet.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Image source={require('../assets/images/icon.png')} style={styles.icon} />
      </View>
      <Text style={styles.title}>GamPay Mx</Text>
      <Text style={styles.subtitle}>Gestiona tus pagos offline de forma segura y rápida.</Text>
      <TextInput
        style={styles.input}
        placeholder="Usuario"
        placeholderTextColor="#cce3c6"
        value={usuario}
        onChangeText={setUsuario}
        autoComplete="off"
        autoCorrect={false}
        autoCapitalize="none"
        textContentType="none"
      />
      <TextInput
        style={styles.input}
        placeholder="Contraseña"
        placeholderTextColor="#cce3c6"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        autoComplete="off"
        autoCorrect={false}
        autoCapitalize="none"
        textContentType="none"
      />
      <TextInput
        style={styles.input}
        placeholder="Wallet"
        placeholderTextColor="#cce3c6"
        value={wallet}
        onChangeText={setWallet}
        autoComplete="off"
        autoCorrect={false}
        autoCapitalize="none"
        textContentType="none"
      />
      <TouchableOpacity 
        style={[styles.button, loading && styles.buttonDisabled]} 
        onPress={handleLogin}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? 'Iniciando sesión...' : 'Entrar'}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.registerButton} onPress={() => router.push('/register')}>
        <Text style={styles.registerText}>Registrarse</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000',
    padding: 20,
  },
  iconContainer: {
    marginBottom: 20,
    alignItems: 'center',
  },
  icon: {
    width: 200,
    height: 200,
    marginBottom: 25,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 30,
    textAlign: 'center',
  },
  input: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: 'rgba(255,255,255,0.1)',
    color: '#fff',
    borderRadius: 8,
    padding: 14,
    marginBottom: 12,
    fontSize: 16,
  },
  button: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#43a047',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonDisabled: {
    backgroundColor: '#666',
    opacity: 0.7,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  registerButton: {
    marginTop: 16,
    alignItems: 'center',
  },
  registerText: {
    color: '#cce3c6',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
