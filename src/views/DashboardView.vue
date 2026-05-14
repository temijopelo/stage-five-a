<template>
  <main class="dashboard-shell">
    <section class="hero-panel">
      <div class="hero-copy">
        <p class="eyebrow">Frontend Wizards Stage 5A</p>
        <h1>Real-time analytics control room</h1>
        <p class="hero-text">
          A high-performance Vue dashboard that simulates live telemetry,
          reconciles malformed payloads, and keeps the interface responsive
          while the stream keeps moving.
        </p>
      </div>

      <div class="hero-status">
        <div class="status-card" :class="store.connectionStatus">
          <span class="status-dot" />
          <div>
            <strong>{{ store.connectionStatus }}</strong>
            <p>{{ store.connectionMessage }}</p>
          </div>
        </div>

        <div class="status-card compact">
          <strong>{{ clock }}</strong>
          <p>Last update {{ lastUpdateLabel }}</p>
        </div>
      </div>
    </section>

    <section class="control-panel">
      <div class="control-group">
        <span>Streaming</span>
        <button class="primary" type="button" @click="store.toggleStreaming()">
          {{ store.isStreaming ? "Pause feed" : "Resume feed" }}
        </button>
      </div>

      <div class="control-group">
        <span>Theme</span>
        <button class="primary" type="button" @click="store.toggleTheme()">
          {{ store.theme === "dark" ? "☀️ Light" : "🌙 Dark" }}
        </button>
      </div>

      <div class="control-group segmented">
        <span>Time range</span>
        <div>
          <button
            v-for="range in ranges"
            :key="range"
            type="button"
            :class="{ active: store.timeRange === range }"
            @click="store.setTimeRange(range)"
          >
            {{ range }}
          </button>
        </div>
      </div>

      <div class="control-group segmented">
        <span>Chart mode</span>
        <div>
          <button
            v-for="mode in chartModes"
            :key="mode"
            type="button"
            :class="{ active: store.chartMode === mode }"
            @click="store.setChartMode(mode)"
          >
            {{ mode }}
          </button>
        </div>
      </div>

      <div class="control-group visibility-grid">
        <span>Datasets</span>
        <button
          v-for="summary in store.summaries"
          :key="summary.definition.key"
          type="button"
          :class="{ active: summary.isVisible }"
          @click="store.toggleSeries(summary.definition.key)"
        >
          {{ summary.definition.label }}
        </button>
      </div>
    </section>

    <section class="metrics-grid">
      <MetricCard
        v-for="summary in store.summaries"
        :key="summary.definition.key"
        :label="summary.definition.label"
        :value="summary.value"
        :unit="summary.definition.unit"
        :trend="summary.delta"
        :detail="
          summary.updatedAt
            ? `Updated ${formatTimestamp(summary.updatedAt)}`
            : 'No samples yet'
        "
        :active="store.focusMetric === summary.definition.key"
        :badge="summary.isVisible ? 'visible' : 'hidden'"
        @click="store.setFocusMetric(summary.definition.key)"
      />
    </section>

    <section class="layout-grid">
      <article class="panel panel--main">
        <header class="panel-head">
          <div>
            <p class="eyebrow">System overview</p>
            <h2>Streaming signal matrix</h2>
          </div>
          <div class="panel-head-meta">
            <span>{{ store.sampleCount }} samples</span>
            <span>{{ store.feedCount }} events</span>
          </div>
        </header>

        <MetricChart
          :title="focusSummary.definition.label"
          :series="store.metricsForChart"
          :mode="store.chartMode"
          :height="360"
          :empty-message="emptyMessage"
        />

        <div class="insight-strip">
          <div>
            <span>Focus metric</span>
            <strong>{{ focusSummary.definition.label }}</strong>
          </div>
          <div>
            <span>Current value</span>
            <strong
              >{{ focusSummary.value.toFixed(1)
              }}{{ focusSummary.definition.unit }}</strong
            >
          </div>
          <div>
            <span>Window</span>
            <strong>{{ store.timeRange }}</strong>
          </div>
        </div>
      </article>

      <aside class="panel panel--side">
        <header class="panel-head">
          <div>
            <p class="eyebrow">Inspection</p>
            <h2>Dataset focus</h2>
          </div>
        </header>

        <div class="focus-card">
          <span class="focus-label">Selected dataset</span>
          <h3>{{ focusSummary.definition.label }}</h3>
          <p>
            {{ focusSummary.definition.unit }} stream with
            {{ focusSummary.history.length }} points in the current window.
          </p>
        </div>

        <ul class="detail-list">
          <li>
            <span>Connection</span>
            <strong>{{ store.connectionStatus }}</strong>
          </li>
          <li>
            <span>Latest sample</span>
            <strong>{{
              store.lastUpdateAt
                ? formatTimestamp(store.lastUpdateAt)
                : "Waiting"
            }}</strong>
          </li>
          <li>
            <span>Visible series</span>
            <strong>{{ visibleSeriesCount }}</strong>
          </li>
        </ul>
      </aside>
    </section>

    <section class="mini-grid">
      <LineChart
        :title="cpuSummary.definition.label"
        :series="[chartSeries('cpu')]"
        :height="260"
      />
      <BarChart
        :title="memorySummary.definition.label"
        :series="[chartSeries('memory')]"
        :height="260"
      />
      <AreaChart
        :title="networkSummary.definition.label"
        :series="[chartSeries('network')]"
        :height="260"
      />
    </section>

    <ActivityFeed />
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useDashboardStore } from "@/stores/dashboardStore";
import { useDataStream } from "@/composables/useDataStream";
import MetricCard from "@/components/dashboard/MetricCard.vue";
import ActivityFeed from "@/components/dashboard/ActivityFeed.vue";
import MetricChart, {
  type ChartSeries,
} from "@/components/charts/MetricChart.vue";
import LineChart from "@/components/charts/LineChart.vue";
import BarChart from "@/components/charts/BarChart.vue";
import AreaChart from "@/components/charts/AreaChart.vue";
import type { MetricKey } from "@/types";

const store = useDashboardStore();
useDataStream();

const ranges = ["1m", "5m", "1h"] as const;
const chartModes = ["line", "bar", "area"] as const;
const clock = ref(new Date().toLocaleTimeString());
let clockTimer: ReturnType<typeof window.setInterval> | null = null;

const emptyMessage = computed(() =>
  store.isStreaming
    ? "Waiting for the next live sample."
    : "Streaming is paused.",
);

const visibleSeriesCount = computed(
  () => Object.values(store.visibleSeries).filter(Boolean).length,
);
const focusSummary = computed(() => store.focusSummary);
const cpuSummary = computed(
  () =>
    store.summaries.find((entry) => entry.definition.key === "cpu") ??
    store.summaries[0]!,
);
const memorySummary = computed(
  () =>
    store.summaries.find((entry) => entry.definition.key === "memory") ??
    store.summaries[1]!,
);
const networkSummary = computed(
  () =>
    store.summaries.find((entry) => entry.definition.key === "network") ??
    store.summaries[2]!,
);

function formatTimestamp(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function chartSeries(metric: MetricKey): ChartSeries {
  const summary = store.summaries.find(
    (entry) => entry.definition.key === metric,
  );

  return {
    key: metric,
    name: summary?.definition.label ?? metric,
    color: summary?.definition.color ?? "#7dd3fc",
    data: summary?.history ?? [],
  };
}

const lastUpdateLabel = computed(() =>
  store.lastUpdateAt ? formatTimestamp(store.lastUpdateAt) : "pending",
);

onMounted(() => {
  clockTimer = window.setInterval(() => {
    clock.value = new Date().toLocaleTimeString();
  }, 1000);

  document.documentElement.setAttribute("data-theme", store.theme);
});

onUnmounted(() => {
  if (clockTimer) {
    clearInterval(clockTimer);
  }
});
</script>

<style scoped>
.dashboard-shell {
  display: grid;
  gap: 1.75rem;
  padding: 1.5rem;
  max-width: 1200px;
  margin: 0 auto;
}

.hero-panel,
.control-panel,
.layout-grid,
.mini-grid,
.metrics-grid {
  display: grid;
  gap: 1rem;
}

.hero-panel {
  grid-template-columns: minmax(0, 1.6fr) minmax(320px, 0.9fr);
  align-items: stretch;
}

.hero-copy,
.hero-status,
.control-panel,
.panel,
.mini-grid > * {
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 28px;
  background: linear-gradient(
    180deg,
    rgba(15, 23, 42, 0.88),
    rgba(2, 6, 23, 0.82)
  );
  box-shadow: 0 30px 80px rgba(2, 6, 23, 0.28);
}

.hero-copy {
  padding: 1.6rem;
}

.hero-copy h1 {
  margin: 0.35rem 0 0;
  font-size: clamp(2.2rem, 4vw, 4.4rem);
  line-height: 0.97;
  letter-spacing: -0.08em;
}

.hero-text {
  max-width: 62ch;
  margin: 1rem 0 0;
  color: #cbd5e1;
  line-height: 1.7;
}

.eyebrow {
  margin: 0;
  color: #7dd3fc;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  font-size: 0.76rem;
}

.hero-status {
  display: grid;
  gap: 1rem;
  padding: 1.2rem;
}

.status-card {
  display: flex;
  align-items: center;
  gap: 0.9rem;
  padding: 1rem;
  border-radius: 22px;
  background: rgba(15, 23, 42, 0.82);
}

.status-card strong,
.panel-head h2,
.focus-card h3 {
  display: block;
  margin: 0;
}

.status-card p,
.panel-head p,
.focus-card p {
  margin: 0.2rem 0 0;
  color: #94a3b8;
}

.status-dot {
  width: 0.9rem;
  height: 0.9rem;
  border-radius: 999px;
  background: #34d399;
  box-shadow: 0 0 0 8px rgba(52, 211, 153, 0.14);
}

.status-card.reconnecting .status-dot,
.status-card.degraded .status-dot {
  background: #f59e0b;
  box-shadow: 0 0 0 8px rgba(245, 158, 11, 0.14);
}

.status-card.paused .status-dot {
  background: #94a3b8;
  box-shadow: 0 0 0 8px rgba(148, 163, 184, 0.12);
}

.status-card.compact {
  justify-content: space-between;
}

.control-panel {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  padding: 1.5rem;
}

.control-group {
  display: grid;
  gap: 0.7rem;
}

.control-group > span {
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  font-size: 0.72rem;
}

.primary,
.segmented button,
.visibility-grid button {
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 16px;
  background: rgba(15, 23, 42, 0.72);
  color: #e2e8f0;
}

.primary {
  padding: 0.92rem 1rem;
}

.segmented > div,
.visibility-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
}

.segmented button,
.visibility-grid button {
  padding: 0.65rem 0.82rem;
}

.segmented button.active,
.visibility-grid button.active {
  background: rgba(125, 211, 252, 0.16);
  border-color: rgba(125, 211, 252, 0.36);
}

.metrics-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  column-gap: 1rem;
}

.layout-grid {
  grid-template-columns: minmax(0, 1.6fr) minmax(320px, 0.9fr);
  align-items: start;
  gap: 1.5rem;
}

.panel {
  padding: 1.2rem;
}

.panel--main {
  display: grid;
  gap: 1rem;
}

.panel-head,
.insight-strip,
.detail-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.panel-head-meta {
  display: flex;
  gap: 0.75rem;
  color: #94a3b8;
  font-size: 0.85rem;
}

.insight-strip {
  border-top: 1px solid rgba(148, 163, 184, 0.14);
  padding-top: 1rem;
  color: #e2e8f0;
}

.insight-strip span,
.detail-list span,
.focus-label {
  display: block;
  color: #94a3b8;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.insight-strip strong,
.detail-list strong {
  font-size: 1rem;
}

.panel--side {
  display: grid;
  gap: 1rem;
}

.focus-card {
  padding: 1rem;
  border-radius: 20px;
  background: linear-gradient(
    180deg,
    rgba(7, 89, 133, 0.2),
    rgba(15, 23, 42, 0.72)
  );
}

.focus-card h3 {
  margin-top: 0.35rem;
  font-size: 1.3rem;
}

.detail-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 0.65rem;
}

.detail-list li {
  padding: 0.85rem 0.95rem;
  border-radius: 18px;
  background: rgba(15, 23, 42, 0.72);
}

.mini-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.mini-grid > * {
  padding: 0.9rem;
}

@media (max-width: 1100px) {
  .hero-panel,
  .layout-grid,
  .control-panel,
  .metrics-grid,
  .mini-grid {
    grid-template-columns: 1fr 1fr;
  }

  .hero-panel,
  .layout-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .control-panel,
  .metrics-grid,
  .mini-grid {
    grid-template-columns: 1fr;
  }

  .hero-copy,
  .hero-status,
  .panel,
  .control-panel {
    border-radius: 22px;
  }

  .insight-strip,
  .panel-head,
  .detail-list li {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
