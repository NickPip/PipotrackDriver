import {API_BASE_URL} from './config';

export type DriverLoad = {
  id: string;
  loadNumber: number;
  brokerReference: string | null;
  pickupAddress: string;
  pickupZip: string | null;
  pickupDate: string;
  deliveryAddress: string;
  deliveryZip: string | null;
  deliveryDate: string;
  miles: number | null;
  weight: number | null;
  rate: number | null;
  vehicleRequired: string | null;
  bidStatus: string;
  bidAmount: number;
};

export type LoginResult = {token: string; driver: {id: string; name: string}};

// Thrown when the backend rejects the appToken (rotated/invalid) — the app
// should sign the driver out and return to login.
export class UnauthorizedError extends Error {}

export async function login(username: string, password: string): Promise<LoginResult> {
  const res = await fetch(`${API_BASE_URL}/api/driver/login`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({username, password}),
  });
  if (!res.ok) {
    throw new Error('Invalid username or password');
  }
  return res.json();
}

export async function fetchLoads(token: string): Promise<DriverLoad[]> {
  const res = await fetch(`${API_BASE_URL}/api/driver/loads`, {
    headers: {Authorization: `Bearer ${token}`},
  });
  if (res.status === 401) {
    throw new UnauthorizedError();
  }
  if (!res.ok) {
    throw new Error('Failed to load offers');
  }
  const json = (await res.json()) as {loads: DriverLoad[]};
  return json.loads;
}

export type Coords = {
  lat: number;
  lon: number;
  speed?: number | null;
  bearing?: number | null;
  altitude?: number | null;
  accuracy?: number | null;
};

export async function postLocation(token: string, coords: Coords): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/api/driver/location`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(coords),
  });
  if (res.status === 401) {
    throw new UnauthorizedError();
  }
}
