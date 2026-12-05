import { ApproxLocation } from '../types';

/**
 * Rounds coordinates to 2 decimal places (~1.1 km precision).
 * Exact GPS location is never stored or sent.
 */
export function roundToOneKm(coord: number): number {
  return Math.round(coord * 100) / 100;
}

export function isGeolocationSupported(): boolean {
  return typeof navigator !== 'undefined' && 'geolocation' in navigator;
}

/**
 * Requests browser location ONLY after explicit user confirmation,
 * and returns coordinates rounded to ~1 km.
 */
export function getApproximateLocation(): Promise<ApproxLocation> {
  return new Promise((resolve, reject) => {
    if (!isGeolocationSupported()) {
      reject(new Error('Location is not available on this phone.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const latRounded = roundToOneKm(pos.coords.latitude);
        const lngRounded = roundToOneKm(pos.coords.longitude);
        resolve({
          latRounded,
          lngRounded,
          label: `${latRounded.toFixed(2)}, ${lngRounded.toFixed(2)} (~1 km)`,
          capturedAt: new Date().toISOString(),
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Location permission was not allowed. Staying OFF.'));
        } else {
          reject(new Error('Could not find area right now. Staying OFF.'));
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 300000,
      }
    );
  });
}
