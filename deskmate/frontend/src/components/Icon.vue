<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(defineProps<{ name: string; size?: number }>(), {
  size: 20,
});

type Shape =
  | { tag: "path"; d: string; fill?: string; stroke?: string }
  | {
      tag: "circle";
      cx: number;
      cy: number;
      r: number;
      fill?: string;
      stroke?: string;
    }
  | {
      tag: "rect";
      x: number;
      y: number;
      width: number;
      height: number;
      rx?: number;
    };

const icons: Record<string, Shape[]> = {
  grid: [
    { tag: "rect", x: 3, y: 3, width: 7.5, height: 7.5, rx: 1.8 },
    { tag: "rect", x: 13.5, y: 3, width: 7.5, height: 7.5, rx: 1.8 },
    { tag: "rect", x: 3, y: 13.5, width: 7.5, height: 7.5, rx: 1.8 },
    { tag: "rect", x: 13.5, y: 13.5, width: 7.5, height: 7.5, rx: 1.8 },
  ],
  desk: [
    { tag: "rect", x: 6.5, y: 3.5, width: 11, height: 6.5, rx: 1.5 },
    { tag: "path", d: "M12 10v2.5M3 12.5h18M5 12.5v8M19 12.5v8M5 16h14" },
  ],
  chat: [
    {
      tag: "path",
      d: "M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z",
    },
    { tag: "path", d: "M8.5 10.5h7M8.5 14h4.5" },
  ],
  chart: [
    {
      tag: "path",
      d: "M4 4v15a1 1 0 0 0 1 1h15M9 16v-4M13.5 16V8M18 16v-6",
    },
  ],
  flask: [
    {
      tag: "path",
      d: "M9 3h6M10 3v5.2L4.6 18.4A2 2 0 0 0 6.4 21h11.2a2 2 0 0 0 1.8-2.6L14 8.2V3M7.2 15h9.6",
    },
  ],
  settings: [
    {
      tag: "path",
      d: "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z",
    },
    { tag: "circle", cx: 12, cy: 12, r: 3 },
  ],
  arrow: [{ tag: "path", d: "M5 12h14M13 6l6 6-6 6" }],
  plus: [{ tag: "path", d: "M12 5v14M5 12h14" }],
  play: [
    {
      tag: "path",
      d: "M7 5.25a.75.75 0 0 1 1.14-.64l10.5 6.75a.75.75 0 0 1 0 1.28l-10.5 6.75A.75.75 0 0 1 7 18.75V5.25Z",
    },
  ],
  stop: [{ tag: "rect", x: 6, y: 6, width: 12, height: 12, rx: 2 }],
  leaf: [
    {
      tag: "path",
      d: "M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10ZM2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12",
    },
  ],
  bell: [
    {
      tag: "path",
      d: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0",
    },
  ],
  sun: [
    { tag: "circle", cx: 12, cy: 12, r: 4 },
    {
      tag: "path",
      d: "M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41",
    },
  ],
  lamp: [
    { tag: "path", d: "M7.5 4h9l2.5 8H5l2.5-8Z" },
    { tag: "path", d: "M12 12v8M8 20h8M15.5 12v3.5" },
  ],
  snow: [
    { tag: "path", d: "M12 2v20M3.34 7l17.32 10M3.34 17l17.32-10" },
    { tag: "path", d: "M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5" },
    {
      tag: "path",
      d: "M17.7 5.9 16.8 9.25 20.1 10.2M6.3 18.1 7.2 14.75 3.9 13.8",
    },
    {
      tag: "path",
      d: "M6.3 5.9 7.2 9.25 3.9 10.2M17.7 18.1 16.8 14.75 20.1 13.8",
    },
  ],
  plug: [
    {
      tag: "path",
      d: "M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0V7ZM12 17v5",
    },
  ],
  temp: [
    { tag: "path", d: "M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z" },
    { tag: "path", d: "M12 10v6" },
    {
      tag: "circle",
      cx: 12,
      cy: 17.5,
      r: 1.25,
      fill: "currentColor",
      stroke: "none",
    },
  ],
  drop: [{ tag: "path", d: "M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" }],
  clock: [
    { tag: "circle", cx: 12, cy: 12, r: 9 },
    { tag: "path", d: "M12 7v5l3 2" },
  ],
  check: [{ tag: "path", d: "M5 12.5l4.5 4.5L19 7.5" }],
  close: [{ tag: "path", d: "M6 6l12 12M18 6L6 18" }],
  mic: [
    { tag: "rect", x: 9, y: 2.5, width: 6, height: 11, rx: 3 },
    { tag: "path", d: "M5 10.5a7 7 0 0 0 14 0M12 17.5v4M8.5 21.5h7" },
  ],
  send: [{ tag: "path", d: "M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" }],
  edit: [
    {
      tag: "path",
      d: "M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z",
    },
  ],
  trash: [
    {
      tag: "path",
      d: "M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6",
    },
  ],
  download: [
    {
      tag: "path",
      d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3",
    },
  ],
  logout: [
    {
      tag: "path",
      d: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
    },
  ],
  user: [
    { tag: "circle", cx: 12, cy: 8, r: 4 },
    { tag: "path", d: "M4 20a8 8 0 0 1 16 0" },
  ],
  shield: [
    {
      tag: "path",
      d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4",
    },
  ],
  code: [{ tag: "path", d: "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" }],
  monitor: [
    { tag: "rect", x: 2.5, y: 3.5, width: 19, height: 13, rx: 2 },
    { tag: "path", d: "M12 16.5v4M8 20.5h8" },
  ],
  chevron: [{ tag: "path", d: "M9 6l6 6-6 6" }],
  info: [
    { tag: "circle", cx: 12, cy: 12, r: 9 },
    { tag: "path", d: "M12 16v-4M12 8h.01" },
  ],
  refresh: [
    {
      tag: "path",
      d: "M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16M16 16h5v5",
    },
  ],
};

const shapes = computed(() => icons[props.name] || icons.grid);
</script>
<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <template v-for="(shape, index) in shapes" :key="index">
      <path
        v-if="shape.tag === 'path'"
        :d="shape.d"
        :fill="shape.fill"
        :stroke="shape.stroke"
      />
      <circle
        v-else-if="shape.tag === 'circle'"
        :cx="shape.cx"
        :cy="shape.cy"
        :r="shape.r"
        :fill="shape.fill"
        :stroke="shape.stroke"
      />
      <rect
        v-else-if="shape.tag === 'rect'"
        :x="shape.x"
        :y="shape.y"
        :width="shape.width"
        :height="shape.height"
        :rx="shape.rx"
      />
    </template>
  </svg>
</template>
