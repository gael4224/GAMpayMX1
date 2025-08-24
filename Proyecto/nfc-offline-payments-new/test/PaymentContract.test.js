const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("PaymentContract", function () {
  let PaymentContract;
  let paymentContract;
  let owner;
  let user1;
  let user2;
  let addrs;

  beforeEach(async function () {
    // Obtener signers
    [owner, user1, user2, ...addrs] = await ethers.getSigners();

    // Desplegar contrato
    PaymentContract = await ethers.getContractFactory("PaymentContract");
    paymentContract = await PaymentContract.deploy();
    await paymentContract.deployed();

    console.log("Contrato desplegado en:", paymentContract.address);
  });

  describe("Despliegue", function () {
    it("Debería desplegar correctamente", async function () {
      expect(paymentContract.address).to.not.equal(ethers.constants.AddressZero);
    });

    it("Debería tener el owner correcto", async function () {
      expect(await paymentContract.owner()).to.equal(owner.address);
    });
  });

  describe("Gestión de Saldos", function () {
    it("Debería agregar saldo correctamente", async function () {
      const amount = ethers.utils.parseEther("100");
      
      await paymentContract.addBalance(user1.address, amount);
      
      const balance = await paymentContract.getBalance(user1.address);
      expect(balance).to.equal(amount);
    });

    it("Debería transferir saldo entre usuarios", async function () {
      const amount = ethers.utils.parseEther("50");
      
      // Agregar saldo a user1
      await paymentContract.addBalance(user1.address, amount);
      
      // Transferir de user1 a user2
      await paymentContract.transferBalance(user1.address, user2.address, amount);
      
      const balance1 = await paymentContract.getBalance(user1.address);
      const balance2 = await paymentContract.getBalance(user2.address);
      
      expect(balance1).to.equal(0);
      expect(balance2).to.equal(amount);
    });

    it("Debería fallar si saldo insuficiente", async function () {
      const amount = ethers.utils.parseEther("100");
      
      await expect(
        paymentContract.transferBalance(user1.address, user2.address, amount)
      ).to.be.revertedWith("Insufficient balance");
    });
  });

  describe("Envío de Pagos", function () {
    beforeEach(async function () {
      // Agregar saldo inicial a user1
      await paymentContract.addBalance(user1.address, ethers.utils.parseEther("1000"));
    });

    it("Debería enviar pago correctamente", async function () {
      const amount = ethers.utils.parseEther("100");
      const description = "Pago de prueba";
      
      // Conectar user1 al contrato
      const user1Contract = paymentContract.connect(user1);
      
      const tx = await user1Contract.sendPayment(user2.address, amount, description);
      const receipt = await tx.wait();
      
      // Verificar saldos
      const balance1 = await paymentContract.getBalance(user1.address);
      const balance2 = await paymentContract.getBalance(user2.address);
      
      expect(balance1).to.equal(ethers.utils.parseEther("900"));
      expect(balance2).to.equal(amount);
      
      // Verificar evento
      const event = receipt.events?.find(e => e.event === 'PaymentSent');
      expect(event).to.not.be.undefined;
      expect(event.args.from).to.equal(user1.address);
      expect(event.args.to).to.equal(user2.address);
      expect(event.args.amount).to.equal(amount);
      expect(event.args.description).to.equal(description);
    });

    it("Debería fallar si saldo insuficiente", async function () {
      const amount = ethers.utils.parseEther("2000"); // Más del saldo disponible
      
      const user1Contract = paymentContract.connect(user1);
      
      await expect(
        user1Contract.sendPayment(user2.address, amount, "Pago grande")
      ).to.be.revertedWith("Insufficient balance");
    });

    it("Debería fallar con dirección inválida", async function () {
      const amount = ethers.utils.parseEther("100");
      
      const user1Contract = paymentContract.connect(user1);
      
      await expect(
        user1Contract.sendPayment(ethers.constants.AddressZero, amount, "Pago inválido")
      ).to.be.revertedWith("Invalid recipient address");
    });

    it("Debería fallar con monto cero", async function () {
      const user1Contract = paymentContract.connect(user1);
      
      await expect(
        user1Contract.sendPayment(user2.address, 0, "Pago cero")
      ).to.be.revertedWith("Amount must be greater than 0");
    });
  });

  describe("Consulta de Transacciones", function () {
    it("Debería obtener transacción correctamente", async function () {
      // Agregar saldo y enviar pago
      await paymentContract.addBalance(user1.address, ethers.utils.parseEther("100"));
      const user1Contract = paymentContract.connect(user1);
      
      const tx = await user1Contract.sendPayment(
        user2.address, 
        ethers.utils.parseEther("50"), 
        "Transacción de prueba"
      );
      const receipt = await tx.wait();
      
      // Obtener transactionId del evento
      const event = receipt.events?.find(e => e.event === 'PaymentSent');
      const transactionId = event.args.transactionId;
      
      // Consultar transacción
      const transaction = await paymentContract.getTransaction(transactionId);
      
      expect(transaction.from).to.equal(user1.address);
      expect(transaction.to).to.equal(user2.address);
      expect(transaction.amount).to.equal(ethers.utils.parseEther("50"));
      expect(transaction.description).to.equal("Transacción de prueba");
      expect(transaction.isCompleted).to.be.true;
    });
  });

  describe("Eventos", function () {
    it("Debería emitir PaymentSent", async function () {
      await paymentContract.addBalance(user1.address, ethers.utils.parseEther("100"));
      const user1Contract = paymentContract.connect(user1);
      
      await expect(
        user1Contract.sendPayment(user2.address, ethers.utils.parseEther("50"), "Test")
      ).to.emit(paymentContract, "PaymentSent")
        .withArgs(
          ethers.utils.keccak256(ethers.utils.defaultAbiCoder.encode(
            ["address", "address", "uint256", "uint256", "string"],
            [user1.address, user2.address, ethers.utils.parseEther("50"), await ethers.provider.getBlockNumber(), "Test"]
          )),
          user1.address,
          user2.address,
          ethers.utils.parseEther("50"),
          "Test",
          await ethers.provider.getBlockNumber()
        );
    });

    it("Debería emitir PaymentReceived", async function () {
      await paymentContract.addBalance(user1.address, ethers.utils.parseEther("100"));
      const user1Contract = paymentContract.connect(user1);
      
      await expect(
        user1Contract.sendPayment(user2.address, ethers.utils.parseEther("50"), "Test")
      ).to.emit(paymentContract, "PaymentReceived");
    });

    it("Debería emitir BalanceUpdated", async function () {
      await expect(
        paymentContract.addBalance(user1.address, ethers.utils.parseEther("100"))
      ).to.emit(paymentContract, "BalanceUpdated")
        .withArgs(user1.address, ethers.utils.parseEther("100"));
    });
  });
});
