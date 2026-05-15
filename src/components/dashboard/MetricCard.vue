<template>
  <div
    class="rounded-3xl border p-4 shadow-[var(--shadow)] backdrop-blur transition duration-200 sm:p-5"
    :class="[severityClass, active ? activeClass : baseClass]"
  >
    <div class="flex items-center justify-between gap-3">
      <p
        class="m-0 text-[0.72rem] uppercase tracking-[0.14em] text-[var(--muted)]"
      >
        {{ label }}
      </p>
      <span
        class="rounded-full border border-[var(--border)] bg-white/5 px-2.5 py-1 text-[0.66rem] uppercase tracking-[0.1em] text-[var(--muted)]"
      >
        {{ badge }}
      </span>
    </div>

    <p
      class="m-0 mt-3 flex items-baseline gap-1 text-[clamp(1.4rem,4vw,2rem)] font-bold leading-none tracking-[-0.04em] text-[var(--text)]"
    >
      {{ displayValue }}
      <span class="text-xs font-medium text-[var(--muted)] sm:text-sm">{{
        unit
      }}</span>
    </p>

    <div class="mt-3 flex items-center justify-between gap-3">
      <p
        class="m-0 text-sm font-semibold"
        :class="trend >= 0 ? 'text-emerald-300' : 'text-rose-300'"
      >
        {{ trend >= 0 ? "▲" : "▼" }} {{ Math.abs(trend).toFixed(1) }}
      </p>
      <p
        v-if="detail"
        class="m-0 text-right text-xs text-[var(--muted)] sm:text-sm"
      >
        {{ detail }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    label: string;
    value: number;
    unit?: string;
    trend?: number;
    detail?: string;
    active?: boolean;
    badge?: string;
  }>(),
  {
    unit: "",
    trend: 0,
    active: false,
    badge: "live",
  },
);

const displayValue = computed(() => props.value.toFixed(1));

// Use theme-aware card backgrounds (no gradients) so light mode stays clean
const activeClass = "border-cyan-300/45 bg-[var(--card-strong)]";
const baseClass = "border-[var(--border)] bg-[var(--card)]";

const severityClass = computed(() => {
  if (props.value >= 80) {
    return "border-rose-300/30 bg-[var(--card)]";
  }

  if (props.value >= 60) {
    return "border-amber-300/30 bg-[var(--card)]";
  }

  return "";
});
</script>
