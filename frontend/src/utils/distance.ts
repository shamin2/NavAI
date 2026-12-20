import type { Coordinate } from "../types/maps";

const earthRadius = 6371000;

function toRadians(value: number) {
  return value * Math.PI / 180;
}

export function calculateDistance(first: Coordinate, second: Coordinate) {
  const latitudeDifference = toRadians(second.latitude - first.latitude);
  const longitudeDifference = toRadians(second.longitude - first.longitude);

  const value =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(toRadians(first.latitude)) *
    Math.cos(toRadians(second.latitude)) *
    Math.sin(longitudeDifference / 2) ** 2;

  return 2 * earthRadius * Math.asin(Math.sqrt(Math.min(1, value)));
}

export function distanceFromRoute(location: Coordinate, geometry: Coordinate[]) {
  if (geometry.length === 0) return Infinity;
  if (geometry.length === 1) return calculateDistance(location, geometry[0]);

  const latitudeScale = Math.PI * earthRadius / 180;
  const longitudeScale = latitudeScale * Math.cos(toRadians(location.latitude));

  let minimumDistance = Infinity;

  for (let index = 0; index < geometry.length - 1; index++) {
    const start = geometry[index];
    const end = geometry[index + 1];

    const startX = (start.longitude - location.longitude) * longitudeScale;
    const startY = (start.latitude - location.latitude) * latitudeScale;
    const endX = (end.longitude - location.longitude) * longitudeScale;
    const endY = (end.latitude - location.latitude) * latitudeScale;

    const differenceX = endX - startX;
    const differenceY = endY - startY;
    const lengthSquared = differenceX ** 2 + differenceY ** 2;

    const projection = lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1,
          -(startX * differenceX + startY * differenceY) / lengthSquared
        ));

    const distance = Math.hypot(
      startX + projection * differenceX,
      startY + projection * differenceY
    );

    minimumDistance = Math.min(minimumDistance, distance);
  }

  return minimumDistance;
}