# data-trex

Data-Trex is a Vue 3 + TypeScript real-time analytics dashboard that simulates a live monitoring system with streaming telemetry, interactive charts, and a searchable activity feed.

## Features

- Real-time simulated streaming with pause/resume and reconnect behavior
- Line, bar, and area charts powered by ECharts
- Typed Pinia store for centralized state management
- Searchable and filterable live activity feed
- Responsive monitoring layout for desktop, tablet, and mobile
- Defensive payload validation and bounded buffers for long-running sessions

## Stack

- Vue 3
- TypeScript
- Pinia
- ECharts + vue-echarts
- date-fns

## Setup

```sh
npm install
npm run dev
```

## Build

```sh
npm run build
```

## Architecture

The app keeps streaming data in a single Pinia store. The store owns metric history, connection status, visible datasets, time ranges, and activity events. The `useDataStream` composable simulates a streaming backend, validates every payload before committing it, and applies an exponential backoff when the simulated connection degrades.

Chart rendering is handled by reusable ECharts wrappers so the dashboard can switch chart modes without duplicating rendering logic. Each series is bounded to a fixed history window to keep updates smooth and avoid memory growth during long sessions.

## Rendering Choices

- Animation is disabled on the live charts to reduce flicker and keep updates stable.
- The store caps history and feed length so the UI stays responsive under continuous updates.
- The feed and summary cards are reactive but intentionally small to keep re-render work predictable.

## Trade-offs

- The stream is mocked instead of using a live WebSocket server so the project stays self-contained.
- The dashboard favors a dense production-style monitoring layout over a minimal beginner UI, which makes the code a little more verbose but much closer to the target submission.
