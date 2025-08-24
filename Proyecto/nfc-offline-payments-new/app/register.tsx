import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, Alert } from 'react-native';
import { router } from 'expo-router';
import authService from '../services/authService';

export default function Register() {
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [wallet, setWallet] = useState('');

  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!nombre || !email || !usuario || !password || !confirmPassword || !wallet) {
      Alert.alert('Error', 'Por favor completa todos los campos');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Las contraseñas no coinciden');
      return;
    }

    setLoading(true);
    try {
      Alert.alert('Registrando', 'Conectando a la blockchain y obteniendo saldo real...');
      
      const result = await authService.register({ 
        nombre, 
        email, 
        usuario, 
        password, 
        confirmPassword, 
        wallet 
      });
      
      if (result.success) {
        Alert.alert('Éxito', result.message, [
          { text: 'OK', onPress: () => router.push('/transactions') }
        ]);
      } else {
        Alert.alert('Error', result.message);
      }
    } catch (error) {
      console.error('Register error:', error);
      Alert.alert('Error', 'Error al conectar con la blockchain. Verifica tu conexión a internet.');
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = () => {
    router.back();
  };

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Image source={require('../assets/images/icon.png')} style={styles.icon} />
      </View>
      <Text style={styles.title}>GamPay Mx</Text>
      <Text style={styles.subtitle}>Crea tu cuenta para gestionar pagos offline</Text>
      
      <TextInput
        style={styles.input}
        placeholder="Nombre completo"
        placeholderTextColor="#cce3c6"
        value={nombre}
        onChangeText={setNombre}
        autoComplete="off"
        autoCorrect={false}
        textContentType="none"
      />
      
      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#cce3c6"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoComplete="off"
        autoCorrect={false}
        textContentType="none"
      />
      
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
        placeholder="Confirmar contraseña"
        placeholderTextColor="#cce3c6"
        secureTextEntry
        value={confirmPassword}
        onChangeText={setConfirmPassword}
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
        onPress={handleRegister}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? 'Registrando...' : 'Registrarse'}
        </Text>
      </TouchableOpacity>
      
      <TouchableOpacity style={styles.loginButton} onPress={handleBackToLogin}>
        <Text style={styles.loginText}>¿Ya tienes cuenta? Iniciar sesión</Text>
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
  loginButton: {
    marginTop: 16,
    alignItems: 'center',
  },
  loginText: {
    color: '#cce3c6',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
