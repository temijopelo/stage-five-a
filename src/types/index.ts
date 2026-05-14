export const METRIC_KEYS = ["cpu", "memory", "network", "latency"] as const;

export type MetricKey = (typeof METRIC_KEYS)[number];
export type TimeRange = "1m" | "5m" | "1h";
export type ChartMode = "line" | "bar" | "area";
export type ConnectionStatus = "live" | "degraded" | "reconnecting" | "paused";

export interface MetricPoint {
  timestamp: number;
  value: number;
  label: string;
}

export interface ActivityEvent {
  id: string;
  timestamp: number;
  message: string;
  severity: "info" | "warning" | "critical";
  source?: MetricKey;
}

export interface MetricDefinition {
  key: MetricKey;
  label: string;
  unit: string;
  color: string;
  min: number;
  max: number;
}

export interface MetricSummary {
  definition: MetricDefinition;
  value: number;
  delta: number;
  updatedAt: number | null;
  history: MetricPoint[];
  isVisible: boolean;
}

export interface StreamSnapshot {
  timestamp: number;
  metrics: Record<MetricKey, number>;
  activity?: {
    message: string;
    severity: ActivityEvent["severity"];
    source?: MetricKey;
  };
  connectionStatus?: ConnectionStatus;
}

export const TIME_RANGE_WINDOWS: Record<TimeRange, number> = {
  "1m": 60_000,
  "5m": 300_000,
  "1h": 3_600_000,
};
