import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface WalletInfoProps {
  address: string;
  network: string;
  balance: number;
  ethBalance?: string;
}

export default function WalletInfo({ address, network, balance, ethBalance }: WalletInfoProps) {
  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const formatCurrency = (value: number) => {
    return `$${value.toFixed(4)}`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.infoRow}>
        <Text style={styles.label}>Wallet:</Text>
        <Text style={styles.value}>{formatAddress(address)}</Text>
      </View>
      <View style={styles.infoRow}>
        <Text style={styles.label}>Red:</Text>
        <Text style={styles.value}>{network}</Text>
      </View>
      <View style={styles.infoRow}>
        <Text style={styles.label}>Saldo USD:</Text>
        <Text style={styles.balance}>{formatCurrency(balance)}</Text>
      </View>
      {ethBalance && (
        <View style={styles.infoRow}>
          <Text style={styles.label}>Saldo MONAD:</Text>
          <Text style={styles.ethBalance}>{ethBalance} MONAD</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 10,
    padding: 15,
    marginVertical: 10,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    color: '#cce3c6',
    fontSize: 14,
    fontWeight: '600',
  },
  value: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  balance: {
    color: '#4caf50',
    fontSize: 16,
    fontWeight: 'bold',
  },
  ethBalance: {
    color: '#2196f3',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
