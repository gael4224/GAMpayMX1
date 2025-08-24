import AsyncStorage from '@react-native-async-storage/async-storage';
import walletService from './walletService';

export interface User {
  id: string;
  nombre: string;
  email: string;
  usuario: string;
  password: string;
  wallet: string;
  balance: number;
  createdAt: string;
}

export interface LoginCredentials {
  usuario: string;
  password: string;
  wallet: string;
}

export interface RegisterData {
  nombre: string;
  email: string;
  usuario: string;
  password: string;
  confirmPassword: string;
  wallet: string;
}

class AuthService {
  private readonly USERS_KEY = 'gamPay_users';
  private readonly CURRENT_USER_KEY = 'gamPay_current_user';

  // Obtener todos los usuarios
  private async getUsers(): Promise<User[]> {
    try {
      const usersJson = await AsyncStorage.getItem(this.USERS_KEY);
      return usersJson ? JSON.parse(usersJson) : [];
    } catch (error) {
      console.error('Error getting users:', error);
      return [];
    }
  }

  // Guardar usuarios
  private async saveUsers(users: User[]): Promise<void> {
    try {
      await AsyncStorage.setItem(this.USERS_KEY, JSON.stringify(users));
    } catch (error) {
      console.error('Error saving users:', error);
    }
  }

  // Registrar nuevo usuario
  async register(userData: RegisterData): Promise<{ success: boolean; message: string; user?: User }> {
    try {
      // Validaciones
      if (!userData.nombre || !userData.email || !userData.usuario || !userData.password || !userData.wallet) {
        return { success: false, message: 'Todos los campos son obligatorios' };
      }

      if (userData.password !== userData.confirmPassword) {
        return { success: false, message: 'Las contraseñas no coinciden' };
      }

      if (userData.password.length < 6) {
        return { success: false, message: 'La contraseña debe tener al menos 6 caracteres' };
      }

      const users = await this.getUsers();

      // Verificar si el usuario ya existe
      const existingUser = users.find(u => u.usuario === userData.usuario || u.email === userData.email);
      if (existingUser) {
        return { success: false, message: 'El usuario o email ya existe' };
      }

      // Verificar que la dirección de wallet sea válida
      if (!walletService.isValidAddress(userData.wallet)) {
        return { success: false, message: 'Dirección de wallet inválida' };
      }

      // Obtener saldo real en USD de la wallet (síncrono)
      let initialBalance = 0;
      try {
        console.log('🔄 [REGISTER] Iniciando obtención de saldo...');
        const balanceResult = await walletService.getBalanceInUSD(userData.wallet);
        console.log('🔄 [REGISTER] Resultado de saldo:', balanceResult);
        
        if (balanceResult.success) {
          initialBalance = balanceResult.balanceUSD || 0;
          console.log(`💰 Saldo real obtenido en registro: $${initialBalance.toFixed(2)} USD`);
        } else {
          console.log('❌ Error al obtener saldo real en registro:', balanceResult.message);
          throw new Error(balanceResult.message);
        }
      } catch (error) {
        console.log('❌ [REGISTER] Error al obtener saldo real en registro:', error);
        console.log('❌ [REGISTER] Stack trace:', error.stack);
        throw new Error(`Error al obtener saldo de la wallet: ${error.message}`);
      }

      // Crear nuevo usuario
      const newUser: User = {
        id: Date.now().toString(),
        nombre: userData.nombre,
        email: userData.email,
        usuario: userData.usuario,
        password: userData.password, // En producción deberías hashear la contraseña
        wallet: userData.wallet,
        balance: initialBalance,
        createdAt: new Date().toISOString()
      };

      users.push(newUser);
      await this.saveUsers(users);

      return { 
        success: true, 
        message: 'Usuario registrado exitosamente',
        user: newUser
      };

    } catch (error) {
      console.error('Error registering user:', error);
      return { success: false, message: 'Error al registrar usuario' };
    }
  }

  // Iniciar sesión
  async login(credentials: LoginCredentials): Promise<{ success: boolean; message: string; user?: User }> {
    try {
      const users = await this.getUsers();

      // Buscar usuario por nombre de usuario o wallet
      const user = users.find(u => 
        (u.usuario === credentials.usuario || u.wallet === credentials.wallet) && 
        u.password === credentials.password
      );

      if (!user) {
        return { success: false, message: 'Usuario o contraseña incorrectos' };
      }

      // Verificar que la dirección de wallet sea válida
      if (!walletService.isValidAddress(user.wallet)) {
        return { success: false, message: 'Dirección de wallet inválida' };
      }

      // Conectar wallet y obtener saldo real (síncrono)
      try {
        console.log('🔄 [LOGIN] Iniciando conexión a wallet...');
        const walletResult = await walletService.connectWallet(user.wallet);
        console.log('🔄 [LOGIN] Resultado de conexión:', walletResult);
        
        if (walletResult.success) {
          console.log('✅ Wallet conectada en login:', walletResult.message);
          
          console.log('🔄 [LOGIN] Iniciando obtención de saldo USD...');
          // Obtener saldo real en USD (síncrono)
          const balanceResult = await walletService.getBalanceInUSD(user.wallet);
          console.log('🔄 [LOGIN] Resultado de saldo USD:', balanceResult);
          
          if (balanceResult.success) {
            user.balance = balanceResult.balanceUSD || 0;
            console.log(`💰 Saldo real obtenido en login: $${user.balance.toFixed(2)} USD`);
            
            console.log('🔄 [LOGIN] Actualizando base de datos...');
            // Actualizar el usuario en la base de datos
            const userIndex = users.findIndex(u => u.id === user.id);
            if (userIndex !== -1) {
              users[userIndex].balance = user.balance;
              await this.saveUsers(users);
              console.log('✅ [LOGIN] Base de datos actualizada');
            }
          } else {
            console.log('❌ Error al obtener saldo real en login:', balanceResult.message);
          }
        } else {
          console.log('❌ Error al conectar wallet en login:', walletResult.message);
        }
      } catch (error) {
        console.log('❌ [LOGIN] Error al conectar wallet:', error);
        console.log('❌ [LOGIN] Stack trace:', error.stack);
        throw new Error(`Error al conectar wallet: ${error.message}`);
      }

      // Guardar usuario actual
      await AsyncStorage.setItem(this.CURRENT_USER_KEY, JSON.stringify(user));

      return { 
        success: true, 
        message: 'Inicio de sesión exitoso',
        user: user
      };

    } catch (error) {
      console.error('Error logging in:', error);
      return { success: false, message: 'Error al iniciar sesión' };
    }
  }

  // Obtener usuario actual
  async getCurrentUser(): Promise<User | null> {
    try {
      const userJson = await AsyncStorage.getItem(this.CURRENT_USER_KEY);
      return userJson ? JSON.parse(userJson) : null;
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  }

  // Cerrar sesión
  async logout(): Promise<void> {
    try {
      console.log('🔄 [LOGOUT] Iniciando limpieza de caché...');
      
      // Eliminar usuario actual
      await AsyncStorage.removeItem(this.CURRENT_USER_KEY);
      console.log('✅ [LOGOUT] Usuario actual eliminado');
      
      // Limpiar caché de wallet
      if (walletService) {
        walletService.disconnectWallet();
        console.log('✅ [LOGOUT] Wallet desconectada');
      }
      
      // Limpiar todas las claves relacionadas con la sesión
      const keysToRemove = [
        this.CURRENT_USER_KEY,
        'wallet_connection',
        'user_balance',
        'user_transactions',
        'wallet_provider'
      ];
      
      for (const key of keysToRemove) {
        try {
          await AsyncStorage.removeItem(key);
        } catch (error) {
          console.log(`⚠️ [LOGOUT] No se pudo eliminar ${key}:`, error);
        }
      }
      
      console.log('✅ [LOGOUT] Caché completamente limpiada');
    } catch (error) {
      console.error('❌ [LOGOUT] Error durante logout:', error);
    }
  }

  // Actualizar saldo del usuario
  async updateUserBalance(userId: string, newBalance: number): Promise<boolean> {
    try {
      const users = await this.getUsers();
      const userIndex = users.findIndex(u => u.id === userId);
      
      if (userIndex === -1) return false;

      users[userIndex].balance = newBalance;
      await this.saveUsers(users);

      // Actualizar usuario actual si es el mismo
      const currentUser = await this.getCurrentUser();
      if (currentUser && currentUser.id === userId) {
        currentUser.balance = newBalance;
        await AsyncStorage.setItem(this.CURRENT_USER_KEY, JSON.stringify(currentUser));
      }

      return true;
    } catch (error) {
      console.error('Error updating user balance:', error);
      return false;
    }
  }

  // Agregar transacción al historial del usuario
  async addTransaction(userId: string, transaction: any): Promise<boolean> {
    try {
      const users = await this.getUsers();
      const userIndex = users.findIndex(u => u.id === userId);
      
      if (userIndex === -1) return false;

      if (!users[userIndex].transactions) {
        users[userIndex].transactions = [];
      }

      users[userIndex].transactions.push({
        id: Date.now().toString(),
        ...transaction,
        date: new Date().toISOString()
      });

      await this.saveUsers(users);
      return true;
    } catch (error) {
      console.error('Error adding transaction:', error);
      return false;
    }
  }

  // Obtener transacciones del usuario
  async getUserTransactions(userId: string): Promise<any[]> {
    try {
      const users = await this.getUsers();
      const user = users.find(u => u.id === userId);
      return user?.transactions || [];
    } catch (error) {
      console.error('Error getting user transactions:', error);
      return [];
    }
  }

  // Actualizar estado de una transacción
  async updateTransactionStatus(userId: string, transactionId: string, status: string, txHash?: string): Promise<boolean> {
    try {
      const users = await this.getUsers();
      const userIndex = users.findIndex(u => u.id === userId);
      
      if (userIndex === -1) return false;

      if (!users[userIndex].transactions) {
        return false;
      }

      const transactionIndex = users[userIndex].transactions.findIndex(tx => tx.id === transactionId);
      
      if (transactionIndex === -1) return false;

      users[userIndex].transactions[transactionIndex].status = status;
      if (txHash) {
        users[userIndex].transactions[transactionIndex].txHash = txHash;
      }

      await this.saveUsers(users);
      console.log(`✅ [AUTH] Transacción ${transactionId} actualizada a estado: ${status}`);
      return true;
    } catch (error) {
      console.error('Error updating transaction status:', error);
      return false;
    }
  }
}

export default new AuthService();
