import { Alert, Platform } from 'react-native';

export function confirm(title: string, message: string, action: string, onConfirm: () => void): void {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancelar', style: 'cancel' },
    { text: action, style: 'destructive', onPress: onConfirm },
  ]);
}

export function notify(title: string, message = ''): void {
  if (Platform.OS === 'web') window.alert([title, message].filter(Boolean).join('\n\n'));
  else Alert.alert(title, message);
}

export const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : 'Algo deu errado. Tente novamente.';
