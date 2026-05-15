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
  <section
    class="rounded-3xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow)] backdrop-blur sm:p-6"
  >
    <header class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p class="m-0 text-[0.72rem] uppercase tracking-[0.14em] text-cyan-300">
          Activity feed
        </p>
        <h2
          class="m-0 mt-1 text-lg font-semibold text-[var(--text)] sm:text-xl"
        >
          Live event stream
        </h2>
      </div>
      <span
        class="rounded-full border border-(--accent-2)/50 bg-(--accent-2)/50 px-3 py-1 text-xs font-medium text-(--accent-2)"
      >
        {{ filteredActivities.length }} events
      </span>
    </header>

    <div class="mt-5 grid gap-3">
      <input
        v-model="query"
        type="search"
        placeholder="Search logs, alerts, and sources"
        class="w-full rounded-2xl border border-[var(--border)] px-4 py-3 text-sm text-[var(--text)] outline-none ring-cyan-300/35 placeholder:text-slate-500 focus:ring-2"
      />
      <div class="flex flex-wrap gap-2">
        <button
          class="rounded-full border px-3 py-1.5 text-xs transition"
          :class="
            severityFilter === 'all'
              ? 'border-(--selected)/40 bg-(--selected)/50 text-(--selected)'
              : 'border-[var(--border)]  text-[var(--muted)] hover:text-[var(--text)]'
          "
          @click="severityFilter = 'all'"
        >
          All
        </button>
        <button
          class="rounded-full border px-3 py-1.5 text-xs transition"
          :class="
            severityFilter === 'info'
              ? 'border-(--selected)/40 bg-(--selected)/50 text-(--selected)'
              : 'border-[var(--border)]  text-[var(--muted)] hover:text-[var(--text)]'
          "
          @click="severityFilter = 'info'"
        >
          Info
        </button>
        <button
          class="rounded-full border px-3 py-1.5 text-xs transition"
          :class="
            severityFilter === 'warning'
              ? 'border-(--selected)/40 bg-(--selected)/50 text-(--selected)'
              : 'border-[var(--border)]  text-[var(--muted)] hover:text-[var(--text)]'
          "
          @click="severityFilter = 'warning'"
        >
          Warning
        </button>
        <button
          class="rounded-full border px-3 py-1.5 text-xs transition"
          :class="
            severityFilter === 'critical'
              ? 'border-(--selected)/40 bg-(--selected)/50 text-(--selected)'
              : 'border-[var(--border)]  text-[var(--muted)] hover:text-[var(--text)]'
          "
          @click="severityFilter = 'critical'"
        >
          Critical
        </button>
      </div>
    </div>

    <div class="mt-4 max-h-[30rem] overflow-y-auto pr-1">
      <TransitionGroup
        v-if="filteredActivities.length"
        name="feed-item"
        tag="ul"
        class="m-0 grid list-none gap-3 p-0"
      >
        <li
          v-for="event in filteredActivities"
          :key="event.id"
          class="rounded-2xl border px-4 py-3"
          :class="
            event.severity === 'critical'
              ? 'border-rose-300/35'
              : event.severity === 'warning'
                ? 'border-amber-300/35'
                : 'border-sky-300/25'
          "
        >
          <div
            class="flex flex-wrap items-center justify-between gap-2 text-[0.68rem] uppercase tracking-[0.12em] text-[var(--muted)]"
          >
            <span>{{ formatTime(event.timestamp) }}</span>
            <span>{{ event.source ?? "system" }}</span>
          </div>
          <p class="m-0 mt-2 text-sm text-[var(--text)] sm:text-[0.95rem]">
            {{ event.message }}
          </p>
        </li>
      </TransitionGroup>

      <div
        v-else
        class="grid min-h-44 place-items-center rounded-2xl border border-dashed border-[var(--border)] text-sm text-[var(--muted)]"
      >
        No events match the current filters.
      </div>
    </div>
  </section>
</template>

<style scoped>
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
