// Backend base URL.
//
// iOS Simulator shares the host machine's network, so localhost works there.
// On a PHYSICAL device, change this to your Mac's LAN IP (e.g.
// http://192.168.1.50:3000) and make sure the device is on the same network.
// Android emulator would use http://10.0.2.2:3000.
export const API_BASE_URL = 'http://localhost:3000';

// Foreground/background location updates are now driven by expo-location's
// distanceInterval + timeInterval in src/locationTask.ts. This constant is
// kept only for back-compat with anything still importing it.
export const LOCATION_INTERVAL_MS = 10_000;
