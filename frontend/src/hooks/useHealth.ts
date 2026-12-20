import { useEffect, useState } from "react";
import { checkHealth } from "../services/health.service";

export function useHealth() {
  const [connected, setConnected] = useState<boolean | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    checkHealth(controller.signal)
      .then(data => setConnected(data.status === "success"))
      .catch(() => {
        if (!controller.signal.aborted) {
          setConnected(false);
        }
      });

    return () => controller.abort();
  }, []);

  return connected;
}