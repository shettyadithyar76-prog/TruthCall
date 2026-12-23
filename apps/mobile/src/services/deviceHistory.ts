import { NativeModules, PermissionsAndroid, Platform } from "react-native";

export interface DeviceCallEntry {
  id: string;
  number: string;
  cachedName: string | null;
  type: "incoming" | "outgoing" | "missed" | "rejected";
  date: number;
  duration: number;
}

export interface DeviceSmsEntry {
  id: string;
  address: string;
  body: string;
  date: number;
}

interface TruthCallDeviceNative {
  getRecentCalls(limit: number): Promise<DeviceCallEntry[]>;
  getRecentSms(limit: number): Promise<DeviceSmsEntry[]>;
}

const nativeDevice = NativeModules.TruthCallDevice as TruthCallDeviceNative | undefined;

export function isDeviceHistorySupported(): boolean {
  return Platform.OS === "android" && Boolean(nativeDevice);
}

export async function requestCallLogPermission(): Promise<boolean> {
  if (Platform.OS !== "android") return false;
  const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_CALL_LOG, {
    title: "Call Log Access",
    message: "TruthCall reads recent call numbers locally to flag spam and identify callers.",
    buttonPositive: "Allow",
    buttonNegative: "Cancel"
  });
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

export async function requestSmsPermissions(): Promise<boolean> {
  if (Platform.OS !== "android") return false;
  const perms = [
    PermissionsAndroid.PERMISSIONS.READ_SMS,
    PermissionsAndroid.PERMISSIONS.RECEIVE_SMS
  ];
  if (Platform.Version >= 33 && PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS) {
    perms.push(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  }
  const results = await PermissionsAndroid.requestMultiple(perms);
  return results[PermissionsAndroid.PERMISSIONS.READ_SMS] === PermissionsAndroid.RESULTS.GRANTED;
}

export async function readRecentCalls(limit = 30): Promise<DeviceCallEntry[]> {
  if (!nativeDevice) return [];
  return nativeDevice.getRecentCalls(limit);
}

export async function readRecentSms(limit = 30): Promise<DeviceSmsEntry[]> {
  if (!nativeDevice) return [];
  return nativeDevice.getRecentSms(limit);
}
