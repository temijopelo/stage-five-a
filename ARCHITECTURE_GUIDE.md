# Vue 3 & Project Architecture Guide

## Part 1: Vue 3 Fundamentals

### 1. **Reactive State Management**

Vue 3 provides ways to create reactive data that automatically updates the UI when values change.

**Key concepts:**

- **`ref()`**: Creates a reactive value wrapper. Must access via `.value` in JS, but auto-unwraps in templates.
- **`reactive()`**: Creates a reactive object. Directly mutable (no `.value` needed).
- **`shallowRef()`**: Reactive ref that doesn't track nested object properties (optimized for performance).
- **`computed()`**: Derived state that updates when dependencies change.

```vue
<script setup>
import { ref, reactive, computed } from "vue";

// Single value reactivity
const count = ref(0);

// Object reactivity
const user = reactive({ name: "Alice", age: 30 });

// Derived state
const doubled = computed(() => count.value * 2);

// Update reactive data
const increment = () => count.value++;
</script>

<template>
  <p>Count: {{ count }}</p>
  <p>Doubled: {{ doubled }}</p>
  <button @click="increment">Increment</button>
</template>
```

### 2. **Template Syntax**

Vue templates use special directives to bind data and handle events.

**Key directives:**

- **`{{ }}` (interpolation)**: Display reactive data
- **`v-for`**: Loop over arrays/objects
- **`v-if`/`v-show`**: Conditionally render
- **`@event`**: Listen to events (e.g., `@click`, `@input`)
- **`:prop`**: Bind data to component props
- **`:class` / `:style`**: Dynamically apply CSS

```vue
<template>
  <!-- Interpolation -->
  <p>Hello {{ name }}</p>

  <!-- Loop with key (critical for list performance) -->
  <div v-for="item in items" :key="item.id">
    {{ item.name }}
  </div>

  <!-- Conditional rendering -->
  <p v-if="isLoaded">Content loaded</p>
  <p v-else>Loading...</p>

  <!-- Event handling -->
  <button @click="handleClick">Click me</button>

  <!-- Dynamic class binding -->
  <div :class="{ active: isActive, 'text-red': hasError }">
    {{ message }}
  </div>

  <!-- Multiple class sources -->
  <div :class="[baseClass, isActive ? 'active' : 'inactive']">
    Combined classes
  </div>
</template>
```

### 3. **Component Props & Events**

Parent-child communication in Vue follows a unidirectional data flow.

```vue
<!-- Child Component (MetricCard.vue) -->
<script setup lang="ts">
defineProps<{
  label: string;
  value: number;
  unit?: string;
}>();

defineEmits<{
  click: [metricKey: string];
}>();
</script>

<template>
  <div @click="$emit('click', label)">{{ label }}: {{ value }}{{ unit }}</div>
</template>

<!-- Parent Component (DashboardView.vue) -->
<template>
  <MetricCard
    :label="'CPU Usage'"
    :value="75"
    unit="%"
    @click="handleMetricClick"
  />
</template>
```

### 4. **Lifecycle Hooks**

Components have lifecycle stages where you can run code.

```vue
<script setup>
import { onMounted, onUnmounted, watch } from "vue";

// Runs after component is mounted (DOM ready)
onMounted(() => {
  console.log("Component mounted!");
});

// Runs before component is destroyed
onUnmounted(() => {
  console.log("Component unmounted!");
});

// Watches reactive value and runs when it changes
watch(
  () => count.value,
  (newVal, oldVal) => {
    console.log(`Count changed from ${oldVal} to ${newVal}`);
  },
);
</script>
```

### 5. **Composition API with `<script setup>`**

Modern Vue uses `<script setup>` which is syntactic sugar for Composition API.

```vue
<script setup lang="ts">
// Imports and logic are automatically exposed to template
import { ref, computed } from "vue";

// Declare reactive state
const items = ref<Item[]>([]);

// Declare computed properties
const total = computed(() =>
  items.value.reduce((sum, item) => sum + item.price, 0),
);

// Declare functions
const addItem = (item: Item) => {
  items.value.push(item);
};

// No need for return() - everything here is auto-exposed
</script>

<template>
  <div>
    <p>Total: ${{ total }}</p>
    <button @click="() => addItem(newItem)">Add</button>
  </div>
</template>
```

---

## Part 2: Project Architecture

### File Structure

```
src/
├── main.ts              # Application entry point
├── App.vue              # Root component
├── types/index.ts       # TypeScript type definitions
├── stores/
│   └── dashboardStore.ts        # Pinia store (central state)
├── composables/
│   └── useDataStream.ts         # Streaming data logic
├── components/
│   ├── dashboard/
│   │   ├── MetricCard.vue       # Individual metric display
│   │   └── ActivityFeed.vue     # Event log
│   └── charts/
│       ├── MetricChart.vue      # Reusable chart component
│       ├── LineChart.vue        # Line chart wrapper
│       └── BarChart.vue         # Bar chart wrapper
├── views/
│   └── DashboardView.vue        # Main dashboard page
└── assets/
    └── main.css                 # Global styles & theme variables
```

### Data Flow Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    useDataStream (Composable)                │
│  - Generates mock streaming data                            │
│  - Validates payloads                                       │
│  - Calls store.ingestSnapshot()                             │
└──────────────────────┬──────────────────────────────────────┘
                       │ pushes data
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                 useDashboardStore (Pinia)                    │
│  - Stores metricData (shallowRef)                           │
│  - Computes summaries (computed)                            │
│  - Manages UI state (timeRange, chartMode, etc.)            │
│  - Caches filtered data                                     │
└──────────────────────┬──────────────────────────────────────┘
                       │ provides reactive state
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              DashboardView Component (View)                  │
│  - Uses store via useDashboardStore()                       │
│  - Renders MetricCard × 4                                   │
│  - Renders MetricChart                                       │
│  - Renders ActivityFeed                                      │
│  - Binds to controls (buttons, toggles)                     │
└─────────────────────────────────────────────────────────────┘
```

---

## Part 3: Key Files Explained

### 1. **src/main.ts** - Application Bootstrap

```typescript
import { createApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import "./assets/main.css";

// Create Vue app instance
createApp(App)
  // Install Pinia (state management)
  .use(createPinia())
  // Mount to DOM element with id="app"
  .mount("#app");
```

**What it does:**

1. Creates a Vue 3 app
2. Installs Pinia for global state management
3. Mounts the root component (`App.vue`) to the `#app` div in `index.html`

---

### 2. **src/types/index.ts** - TypeScript Contracts

```typescript
export const METRIC_KEYS = ["cpu", "memory", "network", "latency"] as const;
export type MetricKey = (typeof METRIC_KEYS)[number]; // "cpu" | "memory" | ...

export interface MetricPoint {
  timestamp: number;
  value: number;
  label: string;
}

export interface StreamSnapshot {
  timestamp: number;
  metrics: Record<MetricKey, number>;
  activity?: {
    message: string;
    severity: "info" | "warning" | "critical";
    source?: MetricKey;
  };
  connectionStatus?: ConnectionStatus;
}
```

**Why it matters:**

- Ensures type safety across the entire app
- Catches errors at compile time (TypeScript)
- Makes refactoring safe and predictable

---

### 3. **src/stores/dashboardStore.ts** - State Management (Pinia)

```typescript
import { defineStore } from "pinia";
import { computed, reactive, ref, shallowRef } from "vue";

export const useDashboardStore = defineStore("dashboard", () => {
  // REACTIVE STATE
  const metricData = shallowRef({
    cpu: [],
    memory: [],
    network: [],
    latency: [],
  });
  const activities = ref([]);
  const timeRange = ref("5m");
  const chartMode = ref("line");
  const theme = ref("dark");

  // COMPUTED STATE (derived from reactive state)
  const summaries = computed(() =>
    METRIC_KEYS.map((key) => ({
      definition: metricDefinitions[key],
      value: latest?.value ?? 0,
      delta: latest.value - previous.value,
      history: getFilteredMetricData(key),
      isVisible: visibleSeries[key],
    })),
  );

  // ACTIONS (methods that mutate state)
  function ingestSnapshot(snapshot: StreamSnapshot) {
    METRIC_KEYS.forEach((key) => {
      pushMetricPoint(key, snapshot.metrics[key], snapshot.timestamp);
    });
    metricData.value = { ...metricData.value }; // Signal update
  }

  function setTimeRange(range: TimeRange) {
    timeRange.value = range;
  }

  // RETURN (public API)
  return {
    metricData,
    activities,
    summaries, // Auto-reactive!
    ingestSnapshot,
    setTimeRange,
  };
});
```

**Key concepts:**

- **Pinia store**: Centralized single-source-of-truth for app state
- **Composition API in stores**: Same as components
- **`computed`**: Automatically updates when dependencies change
- **`shallowRef`**: Performance optimization (only triggers update on reassignment)

**Usage in components:**

```vue
<script setup>
const store = useDashboardStore();

// Auto-reactive: UI updates when store.summaries changes
const summary = computed(() => store.summaries[0]);
</script>

<template>
  <p>{{ store.summaries[0].value }}</p>
  <button @click="store.setTimeRange('1h')">1 Hour</button>
</template>
```

---

### 4. **src/composables/useDataStream.ts** - Business Logic

```typescript
export function useDataStream() {
  const store = useDashboardStore();
  let updateInterval = 600;

  // Generate synthetic data
  function buildSnapshot(timestamp: number) {
    cpu = smoothRandom(cpu, 8, 98, 12);
    // ... generate other metrics
    return { timestamp, metrics: { cpu, memory, network, latency } };
  }

  // Validate payload
  function isSnapshot(value: unknown): value is StreamSnapshot {
    return (
      typeof value?.timestamp === "number" &&
      METRIC_KEYS.every((key) => typeof value.metrics[key] === "number")
    );
  }

  // Main event loop
  function tick() {
    const candidate = buildSnapshot(Date.now());

    if (!isSnapshot(candidate)) {
      store.setConnectionStatus("reconnecting", "Malformed payload");
      return;
    }

    store.ingestSnapshot(candidate); // Push to store
    timeoutId = window.setTimeout(tick, updateInterval);
  }

  // Lifecycle integration
  onMounted(() => {
    watch(
      () => store.isStreaming,
      (isActive) => {
        isActive ? startLoop() : stopLoop();
      },
      { immediate: true },
    );
  });

  onUnmounted(() => {
    stopLoop();
  });
}
```

**Key concepts:**

- **Composable**: Reusable logic extracted from components
- **Lifecycle hooks**: Connect with component mount/unmount
- **Watch**: React to state changes (pattern: watch streaming flag)
- **Separation of concerns**: Data generation separate from UI rendering

**Usage in DashboardView:**

```vue
<script setup>
// One line to activate entire streaming loop
useDataStream();
</script>
```

---

### 5. **src/components/dashboard/MetricCard.vue** - Reusable Component

```vue
<template>
  <div
    class="rounded-3xl border p-4 transition duration-200"
    :class="[severityClass, active ? activeClass : baseClass]"
  >
    <div class="flex justify-between">
      <p class="text-xs uppercase">{{ label }}</p>
      <span class="badge">{{ badge }}</span>
    </div>

    <p class="text-2xl font-bold">
      {{ displayValue }}<span class="text-sm">{{ unit }}</span>
    </p>

    <p :class="trend >= 0 ? 'text-green-500' : 'text-red-500'">
      {{ trend >= 0 ? "▲" : "▼" }} {{ Math.abs(trend).toFixed(1) }}
    </p>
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
    active?: boolean;
    badge?: string;
  }>(),
  { unit: "", trend: 0, active: false, badge: "live" },
);

const displayValue = computed(() => props.value.toFixed(1));

// Dynamic class selection based on props
const severityClass = computed(() => {
  if (props.value >= 80) return "border-rose-300/30";
  if (props.value >= 60) return "border-amber-300/30";
  return "";
});

const activeClass = "border-cyan-300/45 bg-[var(--card-strong)]";
const baseClass = "border-[var(--border)] bg-[var(--card)]";
</script>
```

**Key concepts:**

- **Props**: Input data from parent (labels, values, etc.)
- **Type-safe props**: `withDefaults(defineProps<{ ... }>(), { ... })`
- **Computed classes**: Dynamically apply CSS based on state
- **Reusability**: Same component rendered 4× by parent with different props

**Used in DashboardView:**

```vue
<MetricCard
  v-for="summary in store.summaries"
  :key="summary.definition.key"
  :label="summary.definition.label"
  :value="summary.value"
  :unit="summary.definition.unit"
  :trend="summary.delta"
  :active="store.focusMetric === summary.definition.key"
  @click="store.setFocusMetric(summary.definition.key)"
/>
```

---

### 6. **src/views/DashboardView.vue** - Main View/Page

```vue
<script setup lang="ts">
import { computed } from "vue";
import { useDashboardStore } from "@/stores/dashboardStore";
import { useDataStream } from "@/composables/useDataStream";

// Wire up store
const store = useDashboardStore();

// Wire up streaming
useDataStream();

// Component refs
const ranges = ["1m", "5m", "1h"] as const;
const chartModes = ["line", "bar", "area"] as const;

// UI derived state
const emptyMessage = computed(() =>
  store.isStreaming ? "Waiting for data..." : "Streaming paused.",
);

const focusSummary = computed(() => store.focusSummary);
</script>

<template>
  <main class="mx-auto grid w-full max-w-[1280px] gap-6 px-4 py-5">
    <!-- Hero section -->
    <section class="grid gap-4">
      <div class="rounded-3xl border bg-[var(--card)] p-5">
        <h1>Real-time analytics control room</h1>
        <!-- ... -->
      </div>
    </section>

    <!-- Controls section -->
    <section class="grid gap-4 rounded-3xl bg-[var(--card)] p-4 lg:grid-cols-3">
      <!-- Time range buttons -->
      <div class="grid gap-2">
        <span>Time range</span>
        <div class="flex gap-2">
          <button
            v-for="range in ranges"
            :key="range"
            :class="store.timeRange === range ? 'active' : ''"
            @click="store.setTimeRange(range)"
          >
            {{ range }}
          </button>
        </div>
      </div>

      <!-- More controls... -->
    </section>

    <!-- Metric cards grid -->
    <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard
        v-for="summary in store.summaries"
        :key="summary.definition.key"
        :label="summary.definition.label"
        :value="summary.value"
        :unit="summary.definition.unit"
        :trend="summary.delta"
        :active="store.focusMetric === summary.definition.key"
        @click="store.setFocusMetric(summary.definition.key)"
      />
    </section>

    <!-- Chart section -->
    <section class="grid gap-4 xl:grid-cols-[1.6fr_0.9fr]">
      <article class="rounded-3xl bg-[var(--card)] p-4">
        <MetricChart
          :title="focusSummary.definition.label"
          :series="store.metricsForChart"
          :mode="store.chartMode"
          :height="340"
        />
      </article>

      <!-- Side panel -->
      <aside class="rounded-3xl bg-[var(--card)] p-4">
        <!-- Dataset focus info -->
      </aside>
    </section>

    <!-- Activity feed -->
    <ActivityFeed />
  </main>
</template>
```

**Key concepts:**

- **View orchestration**: Coordinates components and store
- **Prop drilling**: Passes store data down to child components
- **Event bubbling**: Child emits events, parent handles them
- **Responsive grid**: `sm:grid-cols-2 xl:grid-cols-4` means 1 col mobile, 2 on tablet, 4 on desktop

---

## Part 4: Data Flow Example

### Scenario: User clicks "1h" time range button

**Step 1: Click triggers button**

```vue
<button @click="store.setTimeRange('1h')">1h</button>
```

**Step 2: Store method updates reactive state**

```typescript
function setTimeRange(range: TimeRange) {
  timeRange.value = "1h"; // Reactive update
}
```

**Step 3: Computed properties auto-recalculate**

```typescript
const summaries = computed(() =>
  METRIC_KEYS.map((key) => ({
    // ... getFilteredMetricData(key) now filters to 1-hour window
    history: getFilteredMetricData(key), // ← RECALCULATES
  })),
);
```

**Step 4: Template detects change and re-renders**

```vue
<MetricChart :series="store.metricsForChart" />
<!-- Uses new filtered data -->
```

**Reactivity chain:**

```
Button click
  ↓
store.setTimeRange('1h')  [mutation]
  ↓
timeRange.value = '1h'    [reactive state change]
  ↓
summaries computed updates [dependencies changed]
  ↓
metricsForChart computed updates [dependencies changed]
  ↓
Template re-renders       [UI updated]
  ↓
Chart displays new data
```

---

## Part 5: Performance Optimizations Used

### 1. **Memoized Cache** (dashboard Store)

```typescript
let filteredDataCache = { "1m": {...}, "5m": {...}, "1h": {...} };

function getFilteredMetricData(key: MetricKey) {
  const now = Date.now();
  if (now - lastCacheInvalidation > 500) {
    // Only rebuild cache every 500ms, not per snapshot
    lastCacheInvalidation = now;
    // ... rebuild cache for all time ranges
  }
  return filteredDataCache[timeRange.value][key];
}
```

**Why:** Prevents recalculating filtered arrays on every data point.

### 2. **shallowRef for Large Data**

```typescript
const metricData = shallowRef({
  cpu: [],
  memory: [],
  network: [],
  latency: [],
});
```

**Why:** Only tracks the top-level reference, not nested array changes.

### 3. **Debounced Chart Updates** (MetricChart Component)

```typescript
let pendingUpdate: ReturnType<typeof setTimeout> | null = null;

watch([() => props.series, () => props.mode], () => {
  if (pendingUpdate !== null) clearTimeout(pendingUpdate);
  // Only rebuild chart options after 250ms of no changes
  pendingUpdate = setTimeout(() => {
    cachedOption.value = buildChartOption();
  }, 250);
});
```

**Why:** Prevents chart from rebuilding on every data point; batches updates.

### 4. **Reduced Update Frequency**

```typescript
let updateInterval = 600; // 600ms between snapshots
```

**Why:** Smooth updates without overwhelming the UI thread.

---

## Part 6: Theme System

### CSS Variables (src/assets/main.css)

```css
:root {
  --bg: #020617;
  --card: rgba(15, 23, 42, 0.9);
  --text: #f8fafc;
  --muted: #94a3b8;
  --border: rgba(148, 163, 184, 0.14);
}

:root[data-theme="light"] {
  --bg: #f8fafc;
  --card: rgba(255, 255, 255, 0.88);
  --text: #0f172a;
  --muted: #475569;
  --border: rgba(15, 23, 42, 0.12);
}
```

### Usage in Components

```vue
<template>
  <div class="bg-[var(--card)] text-[var(--text)]">
    <!-- Automatically switches on theme change -->
  </div>
</template>
```

### Theme Toggle

```typescript
function toggleTheme() {
  const next = theme.value === "dark" ? "light" : "dark";
  theme.value = next;
  localStorage.setItem("data-trex-theme", next);
  document.documentElement.setAttribute("data-theme", next); // DOM update
}
```

---

## Summary: React Flow

```
User Action (click)
  ↓
Event Handler (@click="...")
  ↓
Store Method (setTimeRange, ingestSnapshot)
  ↓
Reactive State Update (ref, reactive)
  ↓
Computed Properties Recalculate (dependencies detected)
  ↓
Template Detects Changes
  ↓
Vue Re-renders Affected Components
  ↓
DOM Updated
  ↓
User Sees Change
```

**Key Vue principle**: Reactivity is automatic. Change state → UI updates.

---

## Common Vue Patterns in This Project

| Pattern             | Use Case            | Example                                            |
| ------------------- | ------------------- | -------------------------------------------------- |
| **Pinia Store**     | Global state        | `useDashboardStore()`                              |
| **Composable**      | Reusable logic      | `useDataStream()`                                  |
| **Props + Events**  | Parent-child comms  | MetricCard receives props, emits `@click`          |
| **Computed**        | Derived state       | `summaries`, `metricsForChart`                     |
| **v-for + :key**    | List rendering      | `v-for="summary in store.summaries" :key="..."`    |
| **Dynamic class**   | Conditional styling | `:class="[baseClass, active ? activeClass : ...]"` |
| **Watch**           | Side effects        | React to `store.isStreaming` change                |
| **Lifecycle hooks** | Setup/cleanup       | `onMounted`, `onUnmounted`                         |
