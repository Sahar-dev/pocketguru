import ReactNativeBiometrics from 'react-native-biometrics';

export const ensureBiometricAuth = async () => {
  const biometrics = new ReactNativeBiometrics();
  const { available } = await biometrics.isSensorAvailable();
  if (!available) return true;
  const { success } = await biometrics.simplePrompt({ promptMessage: 'Unlock Finance App' });
  return success;
};
