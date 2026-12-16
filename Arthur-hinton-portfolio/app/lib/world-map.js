/* Groups the Places photos by pin for the globe. Each place keeps its own
   photos; a pin's position is its own lat/lng, or its first photo's. */
export function groupPlaces(photos, pins) {
  return Object.entries(pins)
    .map(([id, pin]) => {
      const shots = photos.filter((p) => p.pin === id);
      if (!shots.length) return null;
      return {
        id,
        ...pin,
        lat: pin.lat ?? shots[0].lat,
        lng: pin.lng ?? shots[0].lng,
        photos: shots,
      };
    })
    .filter(Boolean);
}
