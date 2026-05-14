<template>
  <MetricChart v-bind="props" mode="area" />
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
