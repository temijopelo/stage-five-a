<script setup lang="ts">
import { computed, ref } from "vue";
import { format } from "date-fns";
import { useDashboardStore } from "@/stores/dashboardStore";

const store = useDashboardStore();
const query = ref("");
const severityFilter = ref<"all" | "info" | "warning" | "critical">("all");

const filteredActivities = computed(() =>
  store.activities.filter((event) => {
    const matchesQuery =
      !query.value ||
      event.message.toLowerCase().includes(query.value.toLowerCase()) ||
      event.source?.toLowerCase().includes(query.value.toLowerCase());

    const matchesSeverity =
      severityFilter.value === "all" || event.severity === severityFilter.value;

    return matchesQuery && matchesSeverity;
  }),
);

function formatTime(ts: number): string {
  return format(ts, "HH:mm:ss");
}
</script>

<template>
  <section class="feed-panel">
    <header class="feed-header">
      <div>
        <p class="eyebrow">Activity feed</p>
        <h2>Live event stream</h2>
      </div>
      <span class="count">{{ filteredActivities.length }} events</span>
    </header>

    <div class="feed-controls">
      <input
        v-model="query"
        type="search"
        placeholder="Search logs, alerts, and sources"
      />
      <div class="severity-pills">
        <button
          :class="{ active: severityFilter === 'all' }"
          @click="severityFilter = 'all'"
        >
          All
        </button>
        <button
          :class="{ active: severityFilter === 'info' }"
          @click="severityFilter = 'info'"
        >
          Info
        </button>
        <button
          :class="{ active: severityFilter === 'warning' }"
          @click="severityFilter = 'warning'"
        >
          Warning
        </button>
        <button
          :class="{ active: severityFilter === 'critical' }"
          @click="severityFilter = 'critical'"
        >
          Critical
        </button>
      </div>
    </div>

    <div class="feed-body">
      <TransitionGroup
        v-if="filteredActivities.length"
        name="feed-item"
        tag="ul"
        class="feed-list"
      >
        <li
          v-for="event in filteredActivities"
          :key="event.id"
          :class="[`severity-${event.severity}`, { source: event.source }]"
        >
          <div class="feed-meta">
            <span class="time">{{ formatTime(event.timestamp) }}</span>
            <span class="source">{{ event.source ?? "system" }}</span>
          </div>
          <p class="msg">{{ event.message }}</p>
        </li>
      </TransitionGroup>

      <div v-else class="feed-empty">No events match the current filters.</div>
    </div>
  </section>
</template>

<style scoped>
.feed-panel {
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 28px;
  padding: 1.6rem;
  background: linear-gradient(
    180deg,
    rgba(15, 23, 42, 0.88),
    rgba(2, 6, 23, 0.82)
  );
  box-shadow: 0 30px 80px rgba(2, 6, 23, 0.28);
}

.feed-header,
.feed-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.eyebrow {
  margin: 0;
  color: #7dd3fc;
  text-transform: uppercase;
  font-size: 0.75rem;
  letter-spacing: 0.12em;
}

h2 {
  margin: 0.2rem 0 0;
  font-size: clamp(1.15rem, 2vw, 1.45rem);
}

.count {
  padding: 0.4rem 0.7rem;
  border-radius: 999px;
  background: rgba(96, 165, 250, 0.12);
  color: #bfdbfe;
  font-size: 0.82rem;
}

.feed-controls {
  display: grid;
  gap: 1rem;
  margin-top: 1.2rem;
}

input[type="search"] {
  width: 100%;
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-radius: 18px;
  padding: 1rem 1.1rem;
  background: rgba(15, 23, 42, 0.74);
  color: #e2e8f0;
  outline: none;
}

input[type="search"]::placeholder {
  color: #64748b;
}

.severity-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.severity-pills button {
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 999px;
  padding: 0.42rem 0.78rem;
  background: rgba(15, 23, 42, 0.72);
  color: #cbd5e1;
}

.severity-pills button.active {
  background: rgba(125, 211, 252, 0.16);
  color: #f8fafc;
}

.feed-body {
  margin-top: 1rem;
  max-height: 30rem;
  overflow: auto;
  padding-right: 0.6rem;
}

.feed-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 1rem;
}

.feed-list li {
  border-radius: 18px;
  padding: 1rem 1.1rem;
  background: rgba(15, 23, 42, 0.76);
  border: 1px solid rgba(148, 163, 184, 0.1);
}

.feed-list li.severity-info {
  border-color: rgba(125, 211, 252, 0.2);
}

.feed-list li.severity-warning {
  border-color: rgba(251, 191, 36, 0.24);
}

.feed-list li.severity-critical {
  border-color: rgba(248, 113, 113, 0.28);
}

.feed-meta {
  color: #94a3b8;
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.msg {
  margin: 0.45rem 0 0;
  color: #e2e8f0;
  line-height: 1.45;
}

.feed-empty {
  display: grid;
  place-items: center;
  min-height: 12rem;
  color: #94a3b8;
  border-radius: 20px;
  border: 1px dashed rgba(148, 163, 184, 0.16);
}

.feed-item-enter-active,
.feed-item-leave-active {
  transition: all 220ms ease;
}

.feed-item-enter-from,
.feed-item-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>
