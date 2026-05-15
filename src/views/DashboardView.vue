<template>
  <main
    class="mx-auto grid w-full max-w-[1280px] gap-6 px-4 py-5 sm:px-6 lg:gap-8 lg:px-8"
  >
    <section
      class="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.9fr)]"
    >
      <div
        class="rounded-3xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-[var(--shadow)] backdrop-blur sm:p-7"
      >
        <p class="m-0 text-[0.72rem] uppercase tracking-[0.14em] text-cyan-300">
          Data Trex dashboard
        </p>
        <h1
          class="m-0 mt-2 text-[clamp(1.8rem,6vw,4.4rem)] font-bold leading-[0.95] tracking-[-0.06em] text-[var(--text)]"
        >
          Real-time analytics control room
        </h1>
        <p
          class="m-0 mt-4 max-w-[62ch] text-sm leading-7 text-[var(--muted)] sm:text-base"
        >
          Simulating live telemetry reconciles malformed payloads, and keeps the
          interface responsive while the stream keeps moving.
        </p>
      </div>

      <div
        class="grid gap-3 rounded-3xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow)] backdrop-blur sm:p-5"
      >
        <div
          class="flex items-center gap-3 rounded-2xl border border-[var(--border)] p-3"
        >
          <span class="h-3 w-3 rounded-full" :class="statusDotClass" />
          <div>
            <strong class="block text-sm capitalize text-[var(--text)]">{{
              store.connectionStatus
            }}</strong>
            <p class="m-0 mt-1 text-xs text-[var(--muted)] sm:text-sm">
              {{ store.connectionMessage }}
            </p>
          </div>
        </div>

        <div
          class="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] p-3"
        >
          <strong class="text-sm text-[var(--text)] sm:text-base">{{
            clock
          }}</strong>
          <p class="m-0 text-xs text-[var(--muted)] sm:text-sm">
            Last update {{ lastUpdateLabel }}
          </p>
        </div>
      </div>
    </section>

    <section
      class="grid gap-4 rounded-3xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow)] backdrop-blur sm:p-5 lg:grid-cols-2 xl:grid-cols-3"
    >
      <div class="grid gap-2">
        <span
          class="text-[0.68rem] uppercase tracking-[0.12em] text-[var(--muted)]"
        >
          Streaming
        </span>
        <button
          class="rounded-2xl border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--text)] transition"
          type="button"
          @click="store.toggleStreaming()"
        >
          {{ store.isStreaming ? "Pause feed" : "Resume feed" }}
        </button>
      </div>

      <div class="grid gap-2">
        <span
          class="text-[0.68rem] uppercase tracking-[0.12em] text-[var(--muted)]"
        >
          Theme
        </span>
        <button
          class="rounded-2xl border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--text)] transition"
          type="button"
          @click="store.toggleTheme()"
        >
          {{ store.theme === "dark" ? "Light mode" : "Dark mode" }}
        </button>
      </div>

      <div class="flex flex-col gap-2">
        <span
          class="text-[0.68rem] uppercase tracking-[0.12em] text-[var(--muted)]"
        >
          Time range
        </span>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="range in ranges"
            :key="range"
            type="button"
            :class="[
              segmentedBase,
              store.timeRange === range ? segmentedActive : segmentedInactive,
            ]"
            @click="store.setTimeRange(range)"
          >
            {{ range }}
          </button>
        </div>
      </div>

      <div class="grid gap-2">
        <span
          class="text-[0.68rem] uppercase tracking-[0.12em] text-[var(--muted)]"
        >
          Chart mode
        </span>
        <div class="flex flex-col flex-wrap gap-2">
          <button
            v-for="mode in chartModes"
            :key="mode"
            type="button"
            :class="[
              segmentedBase,
              store.chartMode === mode ? segmentedActive : segmentedInactive,
            ]"
            @click="store.setChartMode(mode)"
          >
            {{ mode }}
          </button>
        </div>
      </div>

      <div class="grid gap-2 lg:col-span-2 xl:col-span-1">
        <span
          class="text-[0.68rem] uppercase tracking-[0.12em] text-[var(--muted)]"
        >
          Datasets
        </span>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="summary in store.summaries"
            :key="summary.definition.key"
            type="button"
            :class="[
              segmentedBase,
              summary.isVisible ? segmentedActive : segmentedInactive,
            ]"
            @click="store.toggleSeries(summary.definition.key)"
          >
            {{ summary.definition.label }}
          </button>
        </div>
      </div>
    </section>

    <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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

    <section
      class="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,0.9fr)]"
    >
      <article
        class="grid min-w-0 gap-4 overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow)] backdrop-blur sm:p-5"
      >
        <header
          class="flex flex-col justify-between gap-2 sm:flex-row sm:items-center"
        >
          <div>
            <p
              class="m-0 text-[0.72rem] uppercase tracking-[0.14em] text-cyan-300"
            >
              System overview
            </p>
            <h2 class="m-0 mt-1 text-xl font-semibold text-[var(--text)]">
              Streaming signal matrix
            </h2>
          </div>
          <div class="flex gap-2 text-xs text-[var(--muted)] sm:text-sm">
            <span>{{ store.sampleCount }} samples</span>
            <span>{{ store.feedCount }} events</span>
          </div>
        </header>

        <MetricChart
          class="min-w-0"
          :title="focusSummary.definition.label"
          :series="store.metricsForChart"
          :mode="store.chartMode"
          :height="340"
          :empty-message="emptyMessage"
        />

        <div
          class="grid gap-3 border-t border-[var(--border)] pt-4 sm:grid-cols-3"
        >
          <div>
            <span
              class="block text-[0.68rem] uppercase tracking-[0.12em] text-[var(--muted)]"
            >
              Focus metric
            </span>
            <strong class="text-[var(--text)]">{{
              focusSummary.definition.label
            }}</strong>
          </div>
          <div>
            <span
              class="block text-[0.68rem] uppercase tracking-[0.12em] text-[var(--muted)]"
            >
              Current value
            </span>
            <strong class="text-[var(--text)]"
              >{{ focusSummary.value.toFixed(1)
              }}{{ focusSummary.definition.unit }}</strong
            >
          </div>
          <div>
            <span
              class="block text-[0.68rem] uppercase tracking-[0.12em] text-[var(--muted)]"
            >
              Window
            </span>
            <strong class="text-[var(--text)]">{{ store.timeRange }}</strong>
          </div>
        </div>
      </article>

      <aside
        class="grid gap-4 rounded-3xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow)] backdrop-blur sm:p-5"
      >
        <header>
          <p
            class="m-0 text-[0.72rem] uppercase tracking-[0.14em] text-cyan-300"
          >
            Inspection
          </p>
          <h2 class="m-0 mt-1 text-xl font-semibold text-[var(--text)]">
            Dataset focus
          </h2>
        </header>

        <div class="rounded-2xl border border-cyan-300/20 bg-cyan-400/5 p-4">
          <span
            class="block text-[0.68rem] uppercase tracking-[0.12em] text-[var(--muted)]"
          >
            Selected dataset
          </span>
          <h3 class="m-0 mt-1 text-lg font-semibold text-[var(--text)]">
            {{ focusSummary.definition.label }}
          </h3>
          <p class="m-0 mt-2 text-sm text-[var(--muted)]">
            {{ focusSummary.definition.unit }} stream with
            {{ focusSummary.history.length }} points in the current window.
          </p>
        </div>

        <ul class="m-0 grid list-none gap-2 p-0">
          <li
            class="flex flex-col gap-1 rounded-2xl border border-[var(--border)] p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <span
              class="text-[0.68rem] uppercase tracking-[0.12em] text-[var(--muted)]"
            >
              Connection
            </span>
            <strong class="capitalize text-[var(--text)]">{{
              store.connectionStatus
            }}</strong>
          </li>
          <li
            class="flex flex-col gap-1 rounded-2xl border border-[var(--border)] p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <span
              class="text-[0.68rem] uppercase tracking-[0.12em] text-[var(--muted)]"
            >
              Latest sample
            </span>
            <strong class="text-[var(--text)]">{{
              store.lastUpdateAt
                ? formatTimestamp(store.lastUpdateAt)
                : "Waiting"
            }}</strong>
          </li>
          <li
            class="flex flex-col gap-1 rounded-2xl border border-[var(--border)] p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <span
              class="text-[0.68rem] uppercase tracking-[0.12em] text-[var(--muted)]"
            >
              Visible series
            </span>
            <strong class="text-[var(--text)]">{{ visibleSeriesCount }}</strong>
          </li>
        </ul>
      </aside>
    </section>

    <section class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <LineChart
        :title="cpuSummary.definition.label"
        :series="[chartSeries('cpu')]"
        :height="250"
      />
      <BarChart
        :title="memorySummary.definition.label"
        :series="[chartSeries('memory')]"
        :height="250"
      />
      <AreaChart
        :title="networkSummary.definition.label"
        :series="[chartSeries('network')]"
        :height="250"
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

const segmentedBase =
  "rounded-xl border px-3 py-2 text-xs transition sm:text-sm";
const segmentedActive =
  "border-(--selected)/40 bg-(--selected)/50 text-(--selected)";
const segmentedInactive =
  "border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]";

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

const statusDotClass = computed(() => {
  if (store.connectionStatus === "live") {
    return "bg-emerald-400 shadow-[0_0_0_8px_rgba(52,211,153,0.15)]";
  }

  if (store.connectionStatus === "paused") {
    return "bg-slate-400 shadow-[0_0_0_8px_rgba(148,163,184,0.15)]";
  }

  return "bg-amber-400 shadow-[0_0_0_8px_rgba(245,158,11,0.15)]";
});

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
