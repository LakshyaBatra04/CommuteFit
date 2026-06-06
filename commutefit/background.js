// All Ola Maps API calls go through here to avoid CORS restrictions

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'GEOCODE') {
    geocode(msg.address, msg.apiKey)
      .then(data => sendResponse({ ok: true, data }))
      .catch(e  => sendResponse({ ok: false, error: e.message }));
    return true; // keep channel open for async
  }

  if (msg.type === 'ROUTE') {
    getRoute(msg.origin, msg.dest, msg.apiKey)
      .then(data => sendResponse({ ok: true, data }))
      .catch(e  => sendResponse({ ok: false, error: e.message }));
    return true;
  }
});

async function geocode(address, apiKey) {
  const url = `https://api.olamaps.io/places/v1/geocode?address=${encodeURIComponent(address)}&api_key=${apiKey}`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Geocode HTTP ${r.status}`);
  const d = await r.json();
  if (!d.geocodingResults?.length) throw new Error('Address not found: ' + address);
  const loc = d.geocodingResults[0].geometry.location;
  return { lat: loc.lat, lng: loc.lng };
}

async function getRoute(origin, dest, apiKey) {
  // Correct Ola Maps directions endpoint
  const url = `https://api.olamaps.io/routing/v1/directions?origin=${origin.lat}%2C${origin.lng}&destination=${dest.lat}%2C${dest.lng}&api_key=${apiKey}`;
  const r = await fetch(url, { method: 'POST' });
  if (!r.ok) throw new Error(`Directions HTTP ${r.status}`);
  const d = await r.json();
  if (!d.routes?.length) throw new Error('No route found');
  const leg = d.routes[0].legs[0];
  return {
    duration:     leg.duration,
    distance:     leg.distance,
    durationText: fmt(leg.duration),
    distanceText: fmtDist(leg.distance),
  };
}

function fmt(secs) {
  const m = Math.round(secs / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m/60)}h ${m%60}m`;
}
function fmtDist(m) {
  return m < 1000 ? `${m}m` : `${(m/1000).toFixed(1)} km`;
}