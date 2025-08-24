# 🚀 Despliegue del Contrato Inteligente

## 📋 Requisitos Previos

1. **Node.js** (versión 16 o superior)
2. **npm** o **yarn**
3. **Wallet con MONAD** en Monad Testnet
4. **Clave privada** de la wallet

## 🔧 Configuración

### 1. Instalar Dependencias
```bash
npm install ethers@5.7.2
```

### 2. Configurar Variables de Entorno
```bash
# Crear archivo .env en la raíz del proyecto
echo "PRIVATE_KEY=tu_clave_privada_aqui" > .env
```

### 3. Obtener MONAD de Testnet
- Ve a [Monad Testnet Faucet](https://faucet.testnet.monad.xyz)
- Conecta tu wallet
- Solicita MONAD de testnet

## 🚀 Desplegar el Contrato

### Opción 1: Usando el Script de Despliegue
```bash
# Ejecutar el script de despliegue
node scripts/deploy.js
```

### Opción 2: Despliegue Manual con Hardhat
```bash
# Instalar Hardhat
npm install --save-dev hardhat

# Inicializar proyecto Hardhat
npx hardhat init

# Compilar contratos
npx hardhat compile

# Desplegar
npx hardhat run scripts/deploy.js --network monad-testnet
```

## 📝 Configuración de Hardhat

Crear `hardhat.config.js`:
```javascript
require("@nomicfoundation/hardhat-toolbox");
require('dotenv').config();

module.exports = {
  solidity: "0.8.19",
  networks: {
    "monad-testnet": {
      url: "https://rpc.testnet.monad.xyz",
      accounts: [process.env.PRIVATE_KEY],
      chainId: 1337
    }
  }
};
```

## 🔍 Verificar el Despliegue

### 1. Verificar en Explorer
- Ve a [Monad Testnet Explorer](https://explorer.testnet.monad.xyz)
- Busca la dirección del contrato desplegado

### 2. Verificar en la App
- El archivo `contract-address.json` se actualizará automáticamente
- La app usará la nueva dirección del contrato

## 📊 Funciones del Contrato

### Funciones Principales
- `sendPayment(address _to, uint256 _amount, string _description)` - Enviar pago
- `getBalance(address _user)` - Obtener saldo
- `getTransaction(bytes32 _transactionId)` - Obtener transacción
- `addBalance(address _user, uint256 _amount)` - Agregar saldo (testing)

### Eventos
- `PaymentSent` - Cuando se envía un pago
- `PaymentReceived` - Cuando se recibe un pago
- `BalanceUpdated` - Cuando se actualiza un saldo

## 🧪 Testing

### 1. Agregar Saldo de Testing
```javascript
// Después del despliegue, agregar saldo inicial
await contract.addBalance(walletAddress, ethers.utils.parseEther("1000"));
```

### 2. Probar Envío de Pago
```javascript
// Enviar pago de prueba
const tx = await contract.sendPayment(
  recipientAddress,
  ethers.utils.parseEther("10"),
  "Pago de prueba"
);
```

## 🔧 Integración con la App

### 1. Actualizar Configuración
El archivo `contract-config.json` se actualiza automáticamente con:
- Dirección del contrato
- Información del despliegue
- Configuración de red

### 2. Servicios Integrados
- `contractService.ts` - Interacción con el contrato
- `walletService.ts` - Integración con wallet
- `authService.ts` - Gestión de usuarios

## 🚨 Solución de Problemas

### Error: "Saldo insuficiente"
- Verifica que tu wallet tenga MONAD de testnet
- Usa el faucet para obtener más MONAD

### Error: "Clave privada no válida"
- Verifica que la clave privada esté en el formato correcto
- Asegúrate de que no tenga el prefijo "0x"

### Error: "Contrato no desplegado"
- Verifica que el despliegue se completó correctamente
- Revisa los logs del despliegue
- Verifica la dirección del contrato en el explorer

## 📞 Soporte

Si tienes problemas con el despliegue:
1. Revisa los logs de error
2. Verifica la configuración de red
3. Asegúrate de tener MONAD suficiente
4. Verifica que la clave privada sea correcta

## 🎯 Próximos Pasos

Después del despliegue exitoso:
1. ✅ El contrato estará disponible en Monad Testnet
2. ✅ La app podrá enviar transacciones reales
3. ✅ Los pagos se procesarán en la blockchain
4. ✅ Los eventos se emitirán en tiempo real
