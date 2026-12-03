import { Alert, Platform, type AlertButton } from 'react-native';

/** Alert.alert, das auch im Browser (PC) funktioniert. */
export function showAlert(title: string, message?: string, buttons?: AlertButton[]) {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons);
    return;
  }
  const text = message ? `${title}\n\n${message}` : title;
  const action = buttons?.find((b) => b.style !== 'cancel');
  if (!buttons || buttons.length <= 1) {
    window.alert(text);
    buttons?.[0]?.onPress?.();
    return;
  }
  if (window.confirm(text)) action?.onPress?.();
  else buttons.find((b) => b.style === 'cancel')?.onPress?.();
}
