<template>
  <div
    class="rounded-3xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow)] backdrop-blur"
  >
    <MetricChart v-bind="props" mode="area" />
  </div>
</template>

<script setup lang="ts">
import MetricChart, { type ChartSeries } from "./MetricChart.vue";

const props = defineProps<{
  title: string;
  series: ChartSeries[];
  height?: number;
  emptyMessage?: string;
}>();
</script>
