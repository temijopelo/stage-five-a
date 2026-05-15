import { onMounted, onUnmounted, watch } from "vue";
import { useDashboardStore } from "@/stores/dashboardStore";
import { METRIC_KEYS, type MetricKey, type StreamSnapshot } from "@/types";

export function useDataStream() {
  const store = useDashboardStore();
  let timeoutId: ReturnType<typeof window.setTimeout> | null = null;
  let retryDelay = 2000;
  let cpu = 45;
  let memory = 60;
  let network = 30;
  let latency = 48;
  let updateInterval = 600;

  function smoothRandom(
    previous: number,
    min: number,
    max: number,
    swing = 10,
  ): number {
    const change = (Math.random() - 0.5) * swing;
    return Math.min(max, Math.max(min, previous + change));
  }

  function isSnapshot(value: unknown): value is StreamSnapshot {
    if (!value || typeof value !== "object") {
      return false;
    }

    const payload = value as StreamSnapshot;
    return (
      typeof payload.timestamp === "number" &&
      payload.metrics != null &&
      METRIC_KEYS.every((key) => typeof payload.metrics[key] === "number")
    );
  }

  function buildSnapshot(timestamp: number): unknown {
    cpu = smoothRandom(cpu, 8, 98, 12);
    memory = smoothRandom(memory, 20, 96, 8);
    network = smoothRandom(network, 4, 140, 18);
    latency = smoothRandom(latency, 12, 220, 24);

    const snapshot: StreamSnapshot = {
      timestamp,
      metrics: {
        cpu,
        memory,
        network,
        latency,
      },
    };

    if (Math.random() < 0.18) {
      const events = [
        {
          message: "High CPU burst detected",
          severity: "warning",
          source: "cpu" as MetricKey,
        },
        {
          message: "Packet jitter normalized",
          severity: "info",
          source: "network" as MetricKey,
        },
        {
          message: "Memory threshold approached",
          severity: "warning",
          source: "memory" as MetricKey,
        },
        {
          message: "Latency spike auto-suppressed",
          severity: "critical",
          source: "latency" as MetricKey,
        },
      ] as const;

      snapshot.activity = events[Math.floor(Math.random() * events.length)];
    }

    if (Math.random() < 0.08) {
      return {
        ...snapshot,
        metrics: {
          ...snapshot.metrics,
          latency: Number.NaN,
        },
      };
    }

    if (Math.random() < 0.06) {
      return {
        ...snapshot,
        connectionStatus: "reconnecting",
      };
    }

    return snapshot;
  }

  function tick() {
    if (!store.isStreaming) {
      timeoutId = window.setTimeout(tick, 1000);
      return;
    }

    const candidate = buildSnapshot(Date.now());

    if (!isSnapshot(candidate)) {
      store.setConnectionStatus("reconnecting", "Malformed payload discarded");
      store.addActivity("Discarded malformed stream payload", "warning");
      retryDelay = Math.min(retryDelay * 1.6, 12_000);
      timeoutId = window.setTimeout(tick, retryDelay);
      return;
    }

    store.ingestSnapshot(candidate);
    retryDelay = 2000;

    timeoutId = window.setTimeout(tick, updateInterval);
  }

  function startLoop() {
    if (timeoutId !== null) {
      return;
    }

    store.setConnectionStatus("live", "Stream connected");
    timeoutId = window.setTimeout(tick, 0);
  }

  function stopLoop() {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }

    if (!store.isStreaming) {
      store.setConnectionStatus("paused", "Streaming paused");
    }
  }

  onMounted(() => {
    watch(
      () => store.isStreaming,
      (active) => {
        if (active) {
          startLoop();
          return;
        }

        stopLoop();
      },
      { immediate: true },
    );
  });

  onUnmounted(() => {
    stopLoop();
  });
}
