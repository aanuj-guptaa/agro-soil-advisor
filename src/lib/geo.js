// Browser geolocation (GPS / Wi-Fi), wrapped in a promise with readable errors.
// Works on https and localhost only. Nothing is sent anywhere except the weather lookup.

export function getPosition({ timeoutMs = 12000 } = {}) {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new Error('This browser can’t share its location.'))
    navigator.geolocation.getCurrentPosition(
      (p) =>
        resolve({
          lat: Math.round(p.coords.latitude * 1e4) / 1e4,
          lon: Math.round(p.coords.longitude * 1e4) / 1e4,
          accuracy: Math.round(p.coords.accuracy),
        }),
      (e) =>
        reject(
          new Error(
            e.code === 1
              ? 'Location permission was denied. Allow it in your browser settings, or pick your district below.'
              : e.code === 3
                ? 'Finding your location took too long. Try again outdoors, or pick your district below.'
                : 'Your location isn’t available right now. Pick your district below.',
          ),
        ),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 5 * 60 * 1000 },
    )
  })
}
