import { Platform } from 'react-native';
import Constants from 'expo-constants';

function getLanHost() {
  const host = Constants.expoConfig?.hostUri || Constants.manifest2?.extra?.expoClient?.hostUri || Constants.manifest?.debuggerHost;
  if (!host) return 'localhost';
  const ip = host.split(':')[0];
  return ip || 'localhost';
}

export const API_BASE = Platform.select({
  web: 'http://192.168.1.7:4000',
  default: 'http://192.168.1.7:4000',
});

export const ML_BASE = Platform.select({
  web: 'http://192.168.1.7:4000',
  default: 'http://192.168.1.7:4000',
});


