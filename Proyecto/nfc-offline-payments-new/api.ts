// API client para el frontend
export async function nfcPay(amount: number, wallet: string) {
  const res = await fetch('http://localhost:4000/api/nfc-pay', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount, wallet })
  });
  return res.json();
}

export async function walletConnect(wallet: string) {
  const res = await fetch('http://localhost:4000/api/wallet-connect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ wallet })
  });
  return res.json();
}

export async function gaslessTx(txData: any) {
  const res = await fetch('http://localhost:4000/api/gasless-tx', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(txData)
  });
  return res.json();
}
