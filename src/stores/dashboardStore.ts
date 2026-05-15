import { defineStore } from "pinia";
import { computed, reactive, ref, shallowRef } from "vue";
import { format } from "date-fns";
import {
  METRIC_KEYS,
  TIME_RANGE_WINDOWS,
  type ActivityEvent,
  type ChartMode,
  type ConnectionStatus,
  type MetricDefinition,
  type MetricKey,
  type MetricPoint,
  type MetricSummary,
  type StreamSnapshot,
  type TimeRange,
} from "@/types";

const metricDefinitions: Record<MetricKey, MetricDefinition> = {
  cpu: {
    key: "cpu",
    label: "CPU Usage",
    unit: "%",
    color: "#7dd3fc",
    min: 5,
    max: 98,
  },
  memory: {
    key: "memory",
    label: "Memory Pressure",
    unit: "%",
    color: "#a78bfa",
    min: 18,
    max: 96,
  },
  network: {
    key: "network",
    label: "Network Throughput",
    unit: "MB/s",
    color: "#34d399",
    min: 2,
    max: 140,
  },
  latency: {
    key: "latency",
    label: "Latency",
    unit: "ms",
    color: "#f59e0b",
    min: 8,
    max: 220,
  },
};

const MAX_HISTORY = 1800;
const FEED_LIMIT = 80;

function loadTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "dark";
  const stored = localStorage.getItem("data-trex-theme");
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}

export const useDashboardStore = defineStore("dashboard", () => {
  const metricData = shallowRef<Record<MetricKey, MetricPoint[]>>({
    cpu: [],
    memory: [],
    network: [],
    latency: [],
  });
  let filteredDataCache: Record<TimeRange, Record<MetricKey, MetricPoint[]>> = {
    "1m": { cpu: [], memory: [], network: [], latency: [] },
    "5m": { cpu: [], memory: [], network: [], latency: [] },
    "1h": { cpu: [], memory: [], network: [], latency: [] },
  };
  let lastCacheInvalidation = 0;

  const activities = ref<ActivityEvent[]>([]);
  const isStreaming = ref(true);
  const timeRange = ref<TimeRange>("5m");
  const chartMode = ref<ChartMode>("line");
  const focusMetric = ref<MetricKey>("cpu");
  const connectionStatus = ref<ConnectionStatus>("live");
  const connectionMessage = ref("Stream connected");
  const lastUpdateAt = ref<number | null>(null);
  const theme = ref<"light" | "dark">(loadTheme());
  const visibleSeries = reactive<Record<MetricKey, boolean>>({
    cpu: true,
    memory: true,
    network: true,
    latency: true,
  });

  function getFilteredMetricData(key: MetricKey) {
    const now = Date.now();
    if (now - lastCacheInvalidation > 500) {
      lastCacheInvalidation = now;
      const ranges: TimeRange[] = ["1m", "5m", "1h"];
      ranges.forEach((range) => {
        const cutoff = now - TIME_RANGE_WINDOWS[range];
        METRIC_KEYS.forEach((metricKey) => {
          filteredDataCache[range][metricKey] = metricData.value[
            metricKey
          ].filter((point) => point.timestamp >= cutoff);
        });
      });
    }
    return filteredDataCache[timeRange.value][key];
  }

  const summaries = computed<MetricSummary[]>(() =>
    METRIC_KEYS.map((key) => {
      const history = getFilteredMetricData(key);
      const latest = history.at(-1);
      const previous = history.at(-2);

      return {
        definition: metricDefinitions[key],
        value: latest?.value ?? 0,
        delta: latest && previous ? latest.value - previous.value : 0,
        updatedAt: latest?.timestamp ?? null,
        history,
        isVisible: visibleSeries[key],
      };
    }),
  );

  const visibleSummaries = computed(() =>
    summaries.value.filter((summary) => summary.isVisible),
  );

  const latestCPU = computed(
    () =>
      summaries.value.find((summary) => summary.definition.key === "cpu")
        ?.value ?? 0,
  );
  const latestMemory = computed(
    () =>
      summaries.value.find((summary) => summary.definition.key === "memory")
        ?.value ?? 0,
  );
  const latestNetwork = computed(
    () =>
      summaries.value.find((summary) => summary.definition.key === "network")
        ?.value ?? 0,
  );
  const latestLatency = computed(
    () =>
      summaries.value.find((summary) => summary.definition.key === "latency")
        ?.value ?? 0,
  );

  const focusSummary = computed<MetricSummary>(() => {
    const selected = summaries.value.find(
      (summary) => summary.definition.key === focusMetric.value,
    );

    return (
      selected ??
      summaries.value[0] ?? {
        definition: metricDefinitions.cpu,
        value: 0,
        delta: 0,
        updatedAt: null,
        history: [],
        isVisible: true,
      }
    );
  });

  const metricsForChart = computed(() =>
    visibleSummaries.value.map((summary) => ({
      key: summary.definition.key,
      name: summary.definition.label,
      color: summary.definition.color,
      data: summary.history,
    })),
  );

  const feedCount = computed(() => activities.value.length);
  const sampleCount = computed(() =>
    METRIC_KEYS.reduce((total, key) => total + metricData.value[key].length, 0),
  );

  function pushMetricPoint(key: MetricKey, value: number, timestamp: number) {
    const definition = metricDefinitions[key];
    const clampedValue = Number.isFinite(value)
      ? Math.min(definition.max, Math.max(definition.min, value))
      : definition.min;

    const newPoint = {
      timestamp,
      value: clampedValue,
      label: format(timestamp, "HH:mm:ss"),
    };

    const currentData = metricData.value;
    const keyData = currentData[key];
    keyData.push(newPoint);

    if (keyData.length > MAX_HISTORY) {
      keyData.splice(0, keyData.length - MAX_HISTORY);
    }
  }

  function ingestSnapshot(snapshot: StreamSnapshot) {
    if (!Number.isFinite(snapshot.timestamp)) {
      return;
    }

    METRIC_KEYS.forEach((key) => {
      pushMetricPoint(key, snapshot.metrics[key], snapshot.timestamp);
    });

    metricData.value = { ...metricData.value };

    lastUpdateAt.value = snapshot.timestamp;
    connectionStatus.value = snapshot.connectionStatus ?? "live";
    connectionMessage.value =
      snapshot.connectionStatus === "reconnecting"
        ? "Recovering stream connection"
        : snapshot.connectionStatus === "degraded"
          ? "Stream jitter detected"
          : snapshot.connectionStatus === "paused"
            ? "Streaming paused"
            : "Stream healthy";

    if (snapshot.activity) {
      addActivity(
        snapshot.activity.message,
        snapshot.activity.severity,
        snapshot.activity.source,
      );
    }
  }

  function addActivity(
    message: string,
    severity: ActivityEvent["severity"],
    source?: MetricKey,
  ) {
    activities.value.unshift({
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      message,
      severity,
      source,
    });

    if (activities.value.length > FEED_LIMIT) {
      activities.value.length = FEED_LIMIT;
    }
  }

  function toggleStreaming() {
    isStreaming.value = !isStreaming.value;
  }

  function setStreaming(next: boolean) {
    isStreaming.value = next;
  }

  function setTimeRange(range: TimeRange) {
    timeRange.value = range;
  }

  function setChartMode(mode: ChartMode) {
    chartMode.value = mode;
  }

  function setFocusMetric(metric: MetricKey) {
    focusMetric.value = metric;
  }

  function toggleSeries(metric: MetricKey) {
    visibleSeries[metric] = !visibleSeries[metric];
  }

  function setConnectionStatus(status: ConnectionStatus, message: string) {
    connectionStatus.value = status;
    connectionMessage.value = message;
  }

  function clearActivities() {
    activities.value = [];
  }

  function toggleTheme() {
    const next = theme.value === "dark" ? "light" : "dark";
    theme.value = next;
    localStorage.setItem("data-trex-theme", next);
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", next);
    }
  }

  return {
    metricData,
    activities,
    isStreaming,
    timeRange,
    chartMode,
    focusMetric,
    connectionStatus,
    connectionMessage,
    lastUpdateAt,
    theme,
    visibleSeries,
    latestCPU,
    latestMemory,
    latestNetwork,
    latestLatency,
    summaries,
    focusSummary,
    metricsForChart,
    feedCount,
    sampleCount,
    setStreaming,
    setTimeRange,
    setChartMode,
    setFocusMetric,
    toggleSeries,
    ingestSnapshot,
    addActivity,
    toggleStreaming,
    setConnectionStatus,
    clearActivities,
    toggleTheme,
  };
});
