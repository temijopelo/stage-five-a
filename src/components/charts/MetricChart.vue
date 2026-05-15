<template>
  <div class="chart-shell" :style="{ height: `${height}px` }">
    <div v-if="!hasData" class="chart-empty">
      <strong>{{ title }}</strong>
      <span>{{ emptyMessage }}</span>
    </div>
    <v-chart
      v-else
      class="chart-canvas"
      :style="{ height: `${height}px` }"
      :option="chartOption"
      :update-options="updateOptions"
      autoresize
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import VChart from "vue-echarts";
import { use } from "echarts/core";
import { BarChart, LineChart } from "echarts/charts";
import {
  DataZoomComponent,
  GridComponent,
  LegendComponent,
  TooltipComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { ChartMode, MetricPoint } from "@/types";

use([
  BarChart,
  LineChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  CanvasRenderer,
]);

export interface ChartSeries {
  key: string;
  name: string;
  color: string;
  data: MetricPoint[];
}

const props = withDefaults(
  defineProps<{
    title: string;
    series: ChartSeries[];
    mode?: ChartMode;
    height?: number;
    emptyMessage?: string;
  }>(),
  {
    mode: "line",
    height: 300,
    emptyMessage: "No samples are available for the selected range.",
  },
);

const hasData = computed(() =>
  props.series.some((entry) => entry.data.length > 0),
);
const updateOptions = { notMerge: false, lazyUpdate: true };

let pendingUpdate: ReturnType<typeof setTimeout> | null = null;
const cachedOption = ref<ReturnType<typeof buildChartOption> | null>(null);

function buildChartOption() {
  const labels = props.series[0]?.data.map((point) => point.label) ?? [];
  const maxValue = Math.max(
    10,
    ...props.series.flatMap((entry) => entry.data.map((point) => point.value)),
  );

  return {
    animation: false,
    backgroundColor: "transparent",
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "cross" },
    },
    legend: {
      show: props.series.length > 1,
      top: 8,
      textStyle: { color: "#cbd5e1" },
    },
    grid: {
      left: 16,
      right: 16,
      top: props.series.length > 1 ? 48 : 24,
      bottom: 28,
      containLabel: true,
    },
    dataZoom:
      labels.length > 24
        ? [
            { type: "inside", throttle: 60 },
            {
              type: "slider",
              bottom: 0,
              height: 18,
              borderColor: "rgba(148,163,184,0.25)",
              fillerColor: "rgba(125,211,252,0.22)",
              backgroundColor: "rgba(15,23,42,0.24)",
            },
          ]
        : [],
    xAxis: {
      type: "category",
      data: labels,
      boundaryGap: props.mode === "bar",
      axisLine: { lineStyle: { color: "rgba(148,163,184,0.2)" } },
      axisLabel: { color: "#94a3b8", hideOverlap: true },
    },
    yAxis: {
      type: "value",
      min: 0,
      max: Math.ceil(maxValue * 1.1),
      axisLabel: { color: "#94a3b8" },
      splitLine: { lineStyle: { color: "rgba(148,163,184,0.12)" } },
    },
    series: props.series.map((entry) => ({
      name: entry.name,
      type: props.mode === "bar" ? "bar" : "line",
      data: entry.data.map((point) => point.value),
      smooth: props.mode !== "bar",
      symbol: "none",
      barMaxWidth: 18,
      lineStyle: { width: 2, color: entry.color },
      itemStyle: { color: entry.color },
      areaStyle:
        props.mode === "area"
          ? { color: entry.color, opacity: 0.18 }
          : undefined,
      emphasis: { focus: "series" },
    })),
  };
}

const chartOption = computed(() => {
  if (cachedOption.value === null) {
    cachedOption.value = buildChartOption();
  }
  return cachedOption.value;
});

watch(
  () => [props.series, props.mode],
  () => {
    if (pendingUpdate !== null) {
      clearTimeout(pendingUpdate);
    }
    pendingUpdate = setTimeout(() => {
      cachedOption.value = buildChartOption();
      pendingUpdate = null;
    }, 250);
  },
  { deep: false },
);
</script>

<style scoped>
.chart-shell {
  width: 100%;
  max-width: 100%;
  min-height: 220px;
  position: relative;
  overflow: hidden;
}

.chart-canvas {
  width: 100%;
  max-width: 100%;
}

.chart-empty {
  height: 100%;
  border-radius: 24px;
  border: 1px dashed rgba(148, 163, 184, 0.18);
  display: grid;
  place-items: center;
  gap: 0.35rem;
  color: #94a3b8;
  background: linear-gradient(
    180deg,
    rgba(15, 23, 42, 0.55),
    rgba(15, 23, 42, 0.2)
  );
}

.chart-empty strong {
  color: #e2e8f0;
  letter-spacing: 0.02em;
}
</style>
