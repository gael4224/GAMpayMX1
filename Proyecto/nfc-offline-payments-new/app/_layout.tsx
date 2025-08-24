import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen 
        name="index" 
        options={{ 
          title: 'Login',
          headerShown: false 
        }} 
      />
      <Stack.Screen 
        name="register" 
        options={{ 
          title: 'Registro',
          headerShown: false 
        }} 
      />
      <Stack.Screen 
        name="transactions" 
        options={{ 
          title: 'Transacciones',
          headerShown: false 
        }} 
      />
      <Stack.Screen 
        name="received-payments" 
        options={{ 
          title: 'Pagos Recibidos',
          headerShown: false 
        }} 
      />
    </Stack>
  );
}
