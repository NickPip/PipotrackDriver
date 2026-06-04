import * as TaskManager from 'expo-task-manager';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {TOKEN_KEY} from './auth';
import {postLocation} from './api';

export const LOCATION_TASK = 'pipotrack-driver-location';

type LocationTaskBody = {
  data?: {locations?: Location.LocationObject[]};
  error?: TaskManager.TaskManagerError | null;
};

TaskManager.defineTask(LOCATION_TASK, async (body: LocationTaskBody) => {
  if (body.error) {
    return;
  }
  const locations = body.data?.locations;
  if (!locations || locations.length === 0) {
    return;
  }

  const token = await AsyncStorage.getItem(TOKEN_KEY);
  if (!token) {
    // Driver signed out — stop the service so the OS doesn't keep waking us.
    try {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK);
    } catch {}
    return;
  }

  for (const loc of locations) {
    try {
      await postLocation(token, {
        lat: loc.coords.latitude,
        lon: loc.coords.longitude,
        speed: loc.coords.speed,
        bearing: loc.coords.heading,
        altitude: loc.coords.altitude,
        accuracy: loc.coords.accuracy,
      });
    } catch {
      // Swallow — OS will deliver more fixes; no toast UI available in a
      // headless task. (Add an offline queue here later.)
    }
  }
});

export async function startBackgroundTracking(): Promise<void> {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') {
    throw new Error('Foreground location permission denied');
  }
  const bg = await Location.requestBackgroundPermissionsAsync();
  if (bg.status !== 'granted') {
    throw new Error(
      'Background location permission denied — choose "Always" in Settings to keep sharing when the app is closed.',
    );
  }

  const already = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK);
  if (already) {
    return;
  }

  await Location.startLocationUpdatesAsync(LOCATION_TASK, {
    accuracy: Location.Accuracy.BestForNavigation,
    distanceInterval: 50,
    timeInterval: 10_000,
    showsBackgroundLocationIndicator: true,
    pausesUpdatesAutomatically: false,
    foregroundService: {
      notificationTitle: 'PipoTrack is sharing your location',
      notificationBody: 'Dispatch can see your position while tracking is on.',
      notificationColor: '#0b0b0c',
    },
    activityType: Location.ActivityType.AutomotiveNavigation,
  });
}

export async function stopBackgroundTracking(): Promise<void> {
  const started = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK);
  if (started) {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK);
  }
}

export async function isTrackingActive(): Promise<boolean> {
  return Location.hasStartedLocationUpdatesAsync(LOCATION_TASK);
}
