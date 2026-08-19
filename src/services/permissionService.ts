import { Linking, NativeModules, PermissionsAndroid, Platform } from 'react-native';

export interface AppPermissionsStatus {
  hasNotificationPermission: boolean;
  canScheduleExactAlarms: boolean;
  isIgnoringBatteryOptimizations: boolean;
  allGranted: boolean;
}

const NativeModule = NativeModules.AudioRepeaterModule;

export const permissionService = {
  async checkPermissions(): Promise<AppPermissionsStatus> {
    if (Platform.OS !== 'android') {
      return {
        hasNotificationPermission: true,
        canScheduleExactAlarms: true,
        isIgnoringBatteryOptimizations: true,
        allGranted: true,
      };
    }

    try {
      if (NativeModule && typeof NativeModule.checkPermissions === 'function') {
        const res = await NativeModule.checkPermissions();
        const hasNotif = Boolean(res.hasNotificationPermission);
        const canAlarm = Boolean(res.canScheduleExactAlarms);
        const isOptOut = Boolean(res.isIgnoringBatteryOptimizations);
        return {
          hasNotificationPermission: hasNotif,
          canScheduleExactAlarms: canAlarm,
          isIgnoringBatteryOptimizations: isOptOut,
          allGranted: hasNotif && canAlarm && isOptOut,
        };
      }

      // Fallback check
      if (Platform.Version >= 33) {
        const hasNotif = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
        );
        return {
          hasNotificationPermission: hasNotif,
          canScheduleExactAlarms: true,
          isIgnoringBatteryOptimizations: true,
          allGranted: hasNotif,
        };
      }

      return {
        hasNotificationPermission: true,
        canScheduleExactAlarms: true,
        isIgnoringBatteryOptimizations: true,
        allGranted: true,
      };
    } catch (e) {
      console.warn('Error checking permissions:', e);
      return {
        hasNotificationPermission: true,
        canScheduleExactAlarms: true,
        isIgnoringBatteryOptimizations: true,
        allGranted: true,
      };
    }
  },

  /**
   * Directly triggers the Android in-app system permission dialog
   * allowing the user to tap "Allow" right inside the app without opening system settings.
   */
  async requestNotificationPermission(): Promise<boolean> {
    if (Platform.OS !== 'android') return true;

    try {
      if (Platform.Version >= 33) {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
          {
            title: 'Audio Repeater Notification Permission',
            message:
              'Allow notifications so the repeater can play audio on schedule and show quick playback controls when the app is in background or closed.',
            buttonPositive: 'Allow',
            buttonNegative: 'Not now',
          },
        );
        return result === PermissionsAndroid.RESULTS.GRANTED;
      }
      return true;
    } catch (e) {
      console.warn('Error requesting notification permission:', e);
      return false;
    }
  },

  async requestExactAlarmPermission(): Promise<void> {
    if (Platform.OS !== 'android') return;
    try {
      if (NativeModule && typeof NativeModule.requestExactAlarmPermission === 'function') {
        await NativeModule.requestExactAlarmPermission();
      }
    } catch (e) {
      console.warn('Error requesting exact alarm permission:', e);
    }
  },

  async requestBatteryOptimization(): Promise<void> {
    if (Platform.OS !== 'android') return;
    try {
      if (NativeModule && typeof NativeModule.requestIgnoreBatteryOptimizations === 'function') {
        await NativeModule.requestIgnoreBatteryOptimizations();
      }
    } catch (e) {
      console.warn('Error requesting battery optimization:', e);
    }
  },

  async openNotificationSettings(): Promise<void> {
    if (Platform.OS !== 'android') return;
    try {
      if (NativeModule && typeof NativeModule.openNotificationSettings === 'function') {
        await NativeModule.openNotificationSettings();
        return;
      }
      await Linking.openSettings();
    } catch (e) {
      console.warn('Error opening notification settings:', e);
      await Linking.openSettings();
    }
  },

  async openAppSettings(): Promise<void> {
    if (Platform.OS !== 'android') {
      await Linking.openSettings();
      return;
    }
    try {
      if (NativeModule && typeof NativeModule.openAppSettings === 'function') {
        await NativeModule.openAppSettings();
        return;
      }
      await Linking.openSettings();
    } catch (e) {
      console.warn('Error opening app settings:', e);
      await Linking.openSettings();
    }
  },

  /**
   * Prompts user directly inside the app for required permissions
   */
  async requestAllPermissions(): Promise<boolean> {
    const notifGranted = await this.requestNotificationPermission();
    return notifGranted;
  },
};
