// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title OfflinePayments
 * @dev Contrato para manejar pagos offline en Monad testnet
 * @author Tu Nombre
 */
contract OfflinePayments {
    
    // Variables del propietario y wallets configuradas
    address public owner;
    address public senderWallet;      // Wallet que puede enviar pagos
    address public receiverWallet;    // Wallet que recibe los pagos
    uint256 public maxTransactionAmount; // Límite máximo por transacción
    uint256 public dailyLimit;        // Límite diario de transacciones
    uint256 public dailySpent;        // Cantidad gastada hoy
    uint256 public lastResetDay;      // Último día que se reseteó el contador
    
    // Estructura para almacenar información de transacciones
    struct Transaction {
        address from;
        address to;
        uint256 amount;
        string description;
        uint256 timestamp;
        bool executed;
        bool cancelled;
        bytes32 transactionId;
    }
    
    // Estructura para almacenar información de usuarios
    struct User {
        address walletAddress;
        uint256 balance;
        uint256 totalSent;
        uint256 totalReceived;
        bool isRegistered;
        uint256 lastActivity;
    }
    
    // Variables de estado
    mapping(address => User) public users;
    mapping(bytes32 => Transaction) public transactions;
    mapping(address => bytes32[]) public userTransactions;
    
    // Eventos
    event UserRegistered(address indexed user, uint256 timestamp);
    event PaymentSent(
        bytes32 indexed transactionId,
        address indexed from,
        address indexed to,
        uint256 amount,
        string description,
        uint256 timestamp
    );
    event PaymentReceived(
        bytes32 indexed transactionId,
        address indexed to,
        uint256 amount,
        uint256 timestamp
    );
    event BalanceUpdated(
        address indexed user,
        uint256 newBalance,
        uint256 timestamp
    );
    event TransactionCancelled(
        bytes32 indexed transactionId,
        address indexed from,
        uint256 timestamp
    );
    
    // Constructor
    constructor(
        address _senderWallet,
        address _receiverWallet,
        uint256 _maxTransactionAmount,
        uint256 _dailyLimit
    ) {
        owner = msg.sender;
        senderWallet = _senderWallet;
        receiverWallet = _receiverWallet;
        maxTransactionAmount = _maxTransactionAmount;
        dailyLimit = _dailyLimit;
        dailySpent = 0;
        lastResetDay = block.timestamp / 1 days;
    }
    
    // Modificadores
    modifier onlyOwner() {
        require(msg.sender == owner, "Solo el propietario puede ejecutar esta funcion");
        _;
    }
    
    modifier onlySenderWallet() {
        require(msg.sender == senderWallet, "Solo la wallet remitente puede ejecutar esta funcion");
        _;
    }
    
    modifier onlyRegisteredUser() {
        require(users[msg.sender].isRegistered, "Usuario no registrado");
        _;
    }
    
    modifier onlyTransactionOwner(bytes32 _transactionId) {
        require(transactions[_transactionId].from == msg.sender, "No eres el propietario de esta transaccion");
        _;
    }
    
    modifier transactionExists(bytes32 _transactionId) {
        require(transactions[_transactionId].from != address(0), "Transaccion no existe");
        _;
    }
    
    modifier transactionNotExecuted(bytes32 _transactionId) {
        require(!transactions[_transactionId].executed, "Transaccion ya ejecutada");
        _;
    }
    
    modifier transactionNotCancelled(bytes32 _transactionId) {
        require(!transactions[_transactionId].cancelled, "Transaccion cancelada");
        _;
    }
    
    modifier checkDailyLimit(uint256 _amount) {
        _resetDailyLimitIfNeeded();
        require(dailySpent + _amount <= dailyLimit, "Excede el limite diario");
        _;
    }
    
    modifier checkTransactionLimit(uint256 _amount) {
        require(_amount <= maxTransactionAmount, "Excede el limite por transaccion");
        _;
    }
    
    /**
     * @dev Registrar un nuevo usuario
     * @param _initialBalance Saldo inicial en wei
     */
    function registerUser(uint256 _initialBalance) external payable {
        require(!users[msg.sender].isRegistered, "Usuario ya registrado");
        require(msg.value >= _initialBalance, "Saldo insuficiente enviado");
        
        users[msg.sender] = User({
            walletAddress: msg.sender,
            balance: _initialBalance,
            totalSent: 0,
            totalReceived: 0,
            isRegistered: true,
            lastActivity: block.timestamp
        });
        
        emit UserRegistered(msg.sender, block.timestamp);
        emit BalanceUpdated(msg.sender, _initialBalance, block.timestamp);
    }
    
    /**
     * @dev Crear una transacción de pago offline
     * @param _amount Cantidad a enviar en wei
     * @param _description Descripción del pago
     * @return transactionId ID único de la transacción
     */
    function createOfflinePayment(
        uint256 _amount,
        string memory _description
    ) external onlySenderWallet checkTransactionLimit(_amount) checkDailyLimit(_amount) returns (bytes32 transactionId) {
        require(_amount > 0, "Cantidad debe ser mayor a 0");
        require(users[senderWallet].balance >= _amount, "Saldo insuficiente");
        
        // Generar ID único de transacción
        transactionId = keccak256(
            abi.encodePacked(
                senderWallet,
                receiverWallet,
                _amount,
                _description,
                block.timestamp,
                block.difficulty
            )
        );
        
        // Verificar que la transacción no exista
        require(transactions[transactionId].from == address(0), "Transaccion duplicada");
        
        // Crear la transacción
        transactions[transactionId] = Transaction({
            from: senderWallet,
            to: receiverWallet,
            amount: _amount,
            description: _description,
            timestamp: block.timestamp,
            executed: false,
            cancelled: false,
            transactionId: transactionId
        });
        
        // Agregar a la lista de transacciones del usuario
        userTransactions[senderWallet].push(transactionId);
        
        // Reservar el saldo y actualizar límite diario
        users[senderWallet].balance -= _amount;
        users[senderWallet].lastActivity = block.timestamp;
        dailySpent += _amount;
        
        emit BalanceUpdated(senderWallet, users[senderWallet].balance, block.timestamp);
    }
    
    /**
     * @dev Ejecutar una transacción offline
     * @param _transactionId ID de la transacción a ejecutar
     */
    function executeOfflinePayment(bytes32 _transactionId) 
        external 
        transactionExists(_transactionId)
        transactionNotExecuted(_transactionId)
        transactionNotCancelled(_transactionId)
    {
        Transaction storage transaction = transactions[_transactionId];
        
        // Verificar que el destinatario esté registrado
        require(users[receiverWallet].isRegistered, "Destinatario no registrado");
        
        // Marcar como ejecutada
        transaction.executed = true;
        
        // Transferir fondos
        users[receiverWallet].balance += transaction.amount;
        users[receiverWallet].totalReceived += transaction.amount;
        users[receiverWallet].lastActivity = block.timestamp;
        
        users[senderWallet].totalSent += transaction.amount;
        users[senderWallet].lastActivity = block.timestamp;
        
        emit PaymentSent(
            _transactionId,
            transaction.from,
            transaction.to,
            transaction.amount,
            transaction.description,
            block.timestamp
        );
        
        emit PaymentReceived(
            _transactionId,
            transaction.to,
            transaction.amount,
            block.timestamp
        );
        
        emit BalanceUpdated(receiverWallet, users[receiverWallet].balance, block.timestamp);
    }
    
    /**
     * @dev Cancelar una transacción offline
     * @param _transactionId ID de la transacción a cancelar
     */
    function cancelOfflinePayment(bytes32 _transactionId) 
        external 
        onlySenderWallet
        transactionNotExecuted(_transactionId)
        transactionNotCancelled(_transactionId)
    {
        Transaction storage transaction = transactions[_transactionId];
        
        // Marcar como cancelada
        transaction.cancelled = true;
        
        // Devolver el saldo reservado y restar del límite diario
        users[senderWallet].balance += transaction.amount;
        users[senderWallet].lastActivity = block.timestamp;
        dailySpent -= transaction.amount;
        
        emit TransactionCancelled(_transactionId, senderWallet, block.timestamp);
        emit BalanceUpdated(senderWallet, users[senderWallet].balance, block.timestamp);
    }
    
    /**
     * @dev Agregar saldo a la cuenta (solo para testing)
     * @param _user Dirección del usuario
     * @param _amount Cantidad a agregar
     */
    function addBalance(address _user, uint256 _amount) external payable {
        require(msg.value >= _amount, "Saldo insuficiente enviado");
        require(users[_user].isRegistered, "Usuario no registrado");
        
        users[_user].balance += _amount;
        users[_user].lastActivity = block.timestamp;
        
        emit BalanceUpdated(_user, users[_user].balance, block.timestamp);
    }
    
    /**
     * @dev Función interna para resetear el límite diario si es necesario
     */
    function _resetDailyLimitIfNeeded() internal {
        uint256 currentDay = block.timestamp / 1 days;
        if (currentDay > lastResetDay) {
            dailySpent = 0;
            lastResetDay = currentDay;
        }
    }
    
    /**
     * @dev Obtener información de límites
     * @return _maxTransactionAmount Límite por transacción
     * @return _dailyLimit Límite diario
     * @return _dailySpent Cantidad gastada hoy
     * @return _remainingToday Cantidad restante para hoy
     */
    function getLimitsInfo() external view returns (
        uint256 _maxTransactionAmount,
        uint256 _dailyLimit,
        uint256 _dailySpent,
        uint256 _remainingToday
    ) {
        uint256 currentDay = block.timestamp / 1 days;
        uint256 currentDailySpent = (currentDay > lastResetDay) ? 0 : dailySpent;
        uint256 remainingToday = dailyLimit - currentDailySpent;
        
        return (maxTransactionAmount, dailyLimit, currentDailySpent, remainingToday);
    }
    
    /**
     * @dev Actualizar configuración (solo owner)
     * @param _newMaxTransactionAmount Nuevo límite por transacción
     * @param _newDailyLimit Nuevo límite diario
     */
    function updateLimits(uint256 _newMaxTransactionAmount, uint256 _newDailyLimit) external onlyOwner {
        maxTransactionAmount = _newMaxTransactionAmount;
        dailyLimit = _newDailyLimit;
    }
    
    /**
     * @dev Actualizar wallets (solo owner)
     * @param _newSenderWallet Nueva wallet remitente
     * @param _newReceiverWallet Nueva wallet destinataria
     */
    function updateWallets(address _newSenderWallet, address _newReceiverWallet) external onlyOwner {
        require(_newSenderWallet != address(0), "Wallet remitente invalida");
        require(_newReceiverWallet != address(0), "Wallet destinataria invalida");
        require(_newSenderWallet != _newReceiverWallet, "Las wallets no pueden ser iguales");
        
        senderWallet = _newSenderWallet;
        receiverWallet = _newReceiverWallet;
    }
    
    /**
     * @dev Obtener información de las wallets configuradas
     * @return _senderWallet Wallet remitente
     * @return _receiverWallet Wallet destinataria
     * @return _owner Propietario del contrato
     */
    function getWalletsInfo() external view returns (
        address _senderWallet,
        address _receiverWallet,
        address _owner
    ) {
        return (senderWallet, receiverWallet, owner);
    }
    
    /**
     * @dev Obtener información de un usuario
     * @param _user Dirección del usuario
     * @return Información completa del usuario
     */
    function getUserInfo(address _user) external view returns (User memory) {
        return users[_user];
    }
    
    /**
     * @dev Obtener información de una transacción
     * @param _transactionId ID de la transacción
     * @return Información completa de la transacción
     */
    function getTransactionInfo(bytes32 _transactionId) external view returns (Transaction memory) {
        return transactions[_transactionId];
    }
    
    /**
     * @dev Obtener todas las transacciones de un usuario
     * @param _user Dirección del usuario
     * @return Array de IDs de transacciones
     */
    function getUserTransactions(address _user) external view returns (bytes32[] memory) {
        return userTransactions[_user];
    }
    
    /**
     * @dev Obtener el saldo de un usuario
     * @param _user Dirección del usuario
     * @return Saldo actual
     */
    function getBalance(address _user) external view returns (uint256) {
        return users[_user].balance;
    }
    
    /**
     * @dev Verificar si un usuario está registrado
     * @param _user Dirección del usuario
     * @return true si está registrado
     */
    function isUserRegistered(address _user) external view returns (bool) {
        return users[_user].isRegistered;
    }
    
    /**
     * @dev Obtener estadísticas del contrato
     * @return totalUsers Número total de usuarios
     * @return totalTransactions Número total de transacciones
     * @return totalVolume Volumen total de transacciones
     */
    function getContractStats() external view returns (
        uint256 totalUsers,
        uint256 totalTransactions,
        uint256 totalVolume
    ) {
        // Esta función requeriría iterar sobre todos los usuarios
        // Por simplicidad, retornamos valores básicos
        return (0, 0, 0);
    }
    
    /**
     * @dev Función de emergencia para el propietario del contrato
     * Solo para casos extremos
     */
    function emergencyWithdraw() external {
        // Esta función permitiría al propietario retirar fondos en caso de emergencia
        // Se implementaría con controles de seguridad adicionales
        revert("Funcion de emergencia no implementada");
    }
}