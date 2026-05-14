<template>
  <div class="metric-card" :class="[severityClass, { active }]">
    <div class="metric-topline">
      <p class="label">{{ label }}</p>
      <span class="badge">{{ badge }}</span>
    </div>
    <p class="value">
      {{ displayValue }}<span>{{ unit }}</span>
    </p>
    <div class="metric-bottom">
      <p class="trend" :class="trend >= 0 ? 'up' : 'down'">
        {{ trend >= 0 ? "▲" : "▼" }} {{ Math.abs(trend).toFixed(1) }}
      </p>
      <p v-if="detail" class="detail">{{ detail }}</p>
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

const severityClass = computed(() => {
  if (props.value >= 80) return "critical";
  if (props.value >= 60) return "warning";
  return "normal";
});
</script>

<style scoped>
.metric-card {
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 24px;
  padding: 1.25rem 1.25rem;
  background: linear-gradient(
    180deg,
    rgba(15, 23, 42, 0.86),
    rgba(15, 23, 42, 0.7)
  );
  box-shadow: 0 24px 60px rgba(2, 6, 23, 0.24);
  backdrop-filter: blur(18px);
  transition:
    transform 180ms ease,
    border-color 180ms ease,
    box-shadow 180ms ease;
}

.metric-card.active {
  border-color: rgba(125, 211, 252, 0.56);
  box-shadow: 0 30px 72px rgba(8, 47, 73, 0.28);
  transform: translateY(-2px);
}

.metric-card.critical {
  background: linear-gradient(
    180deg,
    rgba(91, 33, 182, 0.16),
    rgba(15, 23, 42, 0.84)
  );
}

.metric-card.warning {
  background: linear-gradient(
    180deg,
    rgba(217, 119, 6, 0.14),
    rgba(15, 23, 42, 0.84)
  );
}

.metric-topline,
.metric-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.label {
  margin: 0;
  color: #94a3b8;
  font-size: 0.85rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.badge {
  border-radius: 999px;
  padding: 0.22rem 0.65rem;
  background: rgba(148, 163, 184, 0.12);
  color: #cbd5e1;
  font-size: 0.72rem;
  text-transform: uppercase;
}

.value {
  margin: 0.65rem 0 0.9rem;
  display: flex;
  align-items: baseline;
  gap: 0.4rem;
  font-size: clamp(1.4rem, 2vw, 2rem);
  font-weight: 700;
  letter-spacing: -0.04em;
}

.value span {
  font-size: 0.9rem;
  color: #94a3b8;
  font-weight: 500;
}

.trend {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 600;
}

.trend.up {
  color: #86efac;
}

.trend.down {
  color: #fda4af;
}

.detail {
  margin: 0;
  color: #cbd5e1;
  font-size: 0.82rem;
  text-align: right;
}
</style>
