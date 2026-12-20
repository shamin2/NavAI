const minimumRequestIntervalMs = 1000;
const maximumWaitingTimeMs = 3000;

let nextAllowedRequestTime = 0;

// Control the frequency of Nominatim requests
export async function waitForNominatim() {
  const currentTime = Date.now();
  const scheduledRequestTime = Math.max(currentTime, nextAllowedRequestTime);
  const waitingTimeMs = scheduledRequestTime - currentTime;

  if (waitingTimeMs > maximumWaitingTimeMs) {
    throw new Error("Location provider is busy");
  }

  nextAllowedRequestTime = scheduledRequestTime + minimumRequestIntervalMs;

  if (waitingTimeMs > 0) {
    await new Promise(resolve => setTimeout(resolve, waitingTimeMs));
  }
}