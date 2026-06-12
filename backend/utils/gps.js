/**
 * Haversine formula – calculate distance between two GPS coordinates
 * Returns distance in meters
 */
const haversineDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371000; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // in meters
};

/**
 * Verify student is within allowed radius of classroom
 */
const verifyGPSLocation = (
  classroomLat,
  classroomLon,
  studentLat,
  studentLon,
  allowedRadius = 100
) => {
  // Dev bypass mode
  if (process.env.SKIP_GPS_CHECK === 'true') {
    return { valid: true, distance: 0, message: 'GPS check bypassed (dev mode)' };
  }

  if (!studentLat || !studentLon) {
    return { valid: false, distance: null, message: 'Student location not provided' };
  }

  const distance = haversineDistance(classroomLat, classroomLon, studentLat, studentLon);

  if (distance <= allowedRadius) {
    return { valid: true, distance: Math.round(distance), message: 'Within classroom radius' };
  }

  return {
    valid: false,
    distance: Math.round(distance),
    message: `You are ${Math.round(distance)}m away from the classroom. Maximum allowed: ${allowedRadius}m`,
  };
};

module.exports = { haversineDistance, verifyGPSLocation };
