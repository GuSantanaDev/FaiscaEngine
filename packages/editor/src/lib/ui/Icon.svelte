<script lang="ts">
  type IconName =
    | 'spark'
    | 'plus'
    | 'close'
    | 'folder'
    | 'save'
    | 'undo'
    | 'redo'
    | 'play'
    | 'pause'
    | 'preview'
    | 'eye'
    | 'eyeOff'
    | 'lock'
    | 'unlock'
    | 'trash'
    | 'copy'
    | 'layers'
    | 'box'
    | 'scene'
    | 'cursor'
    | 'fit'
    | 'zoomIn'
    | 'zoomOut'
    | 'grid'
    | 'snap'
    | 'chevronDown'
    | 'chevronRight'
    | 'info'
    | 'warning'
    | 'check'
    | 'sliders'
    | 'display'
    | 'keyboard'
    | 'sprite'
    | 'player'
    | 'text'
    | 'tilemap'
    | 'sound'
    | 'api'
    | 'control'
    | 'group'
    | 'events';

  let {
    name,
    size = 18,
    strokeWidth = 1.8,
  }: { name: IconName; size?: number; strokeWidth?: number } = $props();
</script>

<svg
  class="ui-icon"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width={strokeWidth}
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
  focusable="false"
>
  {#if name === 'spark'}
    <path d="M12 2.5l2.1 7.4 7.4 2.1-7.4 2.1L12 21.5l-2.1-7.4L2.5 12l7.4-2.1z" />
    <path d="M18.5 3.5v3M17 5h3" stroke-width="1.4" />
  {:else if name === 'plus'}
    <path d="M12 5v14M5 12h14" />
  {:else if name === 'close'}
    <path d="M6 6l12 12M18 6L6 18" />
  {:else if name === 'folder'}
    <path
      d="M3 7.5A1.5 1.5 0 0 1 4.5 6h4l2 2h9A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"
    />
  {:else if name === 'save'}
    <path d="M5 3.5h11l3 3v14H5z" />
    <path d="M8 3.5v6h7v-6M8 20.5v-6h8v6" />
  {:else if name === 'undo'}
    <path d="M20.5 18a7 7 0 0 0-7-7H4" />
    <path d="M8 7L4 11l4 4" />
  {:else if name === 'redo'}
    <path d="M3.5 18a7 7 0 0 1 7-7H20" />
    <path d="M16 7l4 4-4 4" />
  {:else if name === 'play'}
    <path d="M8.5 4.8v14.4L20 12z" />
  {:else if name === 'pause'}
    <path d="M8.5 5v14M15.5 5v14" />
  {:else if name === 'preview'}
    <path d="M3 5.5h18v11H3z" />
    <path d="M8.5 20.5h7M12 16.5v4" />
    <path d="M10.5 8.5v5l4-2.5z" />
  {:else if name === 'eye'}
    <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" />
    <circle cx="12" cy="12" r="2.8" />
  {:else if name === 'eyeOff'}
    <path d="M4 4l16 16" />
    <path
      d="M9.9 5.6A10.5 10.5 0 0 1 12 5.4c6 0 9.5 6.6 9.5 6.6a18 18 0 0 1-2.6 3.4M6.4 7.5A17 17 0 0 0 2.5 12s3.5 6.6 9.5 6.6a10 10 0 0 0 4.4-1"
    />
    <path d="M10.1 10.1a2.8 2.8 0 0 0 3.9 3.9" />
  {:else if name === 'lock'}
    <rect x="5" y="10" width="14" height="10.5" rx="2" />
    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
  {:else if name === 'unlock'}
    <rect x="5" y="10" width="14" height="10.5" rx="2" />
    <path d="M8 10V7a4 4 0 0 1 7-2.6" />
  {:else if name === 'trash'}
    <path d="M4 7h16M9.5 7V4.5h5V7" />
    <path d="M6.5 7l1 13h9l1-13M10 11v5M14 11v5" />
  {:else if name === 'copy'}
    <rect x="8.5" y="8.5" width="11" height="11" rx="1.5" />
    <path
      d="M15.5 8.5v-3a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 5.5V14A1.5 1.5 0 0 0 6 15.5h2.5"
    />
  {:else if name === 'layers'}
    <path d="M12 3l8 4.5-8 4.5-8-4.5z" />
    <path d="M4 12l8 4.5 8-4.5M4 16.5l8 4.5 8-4.5" />
  {:else if name === 'box'}
    <path d="M12 2.8l8 4.4v9.6L12 21.2 4 16.8V7.2z" />
    <path d="M4 7.2l8 4.4 8-4.4M12 11.6v9.6" />
  {:else if name === 'scene'}
    <path
      d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"
    />
    <circle cx="12" cy="12" r="2" />
  {:else if name === 'cursor'}
    <path d="M5 3.7l5.4 16.1 2.7-6.6 7-2.8z" />
  {:else if name === 'fit'}
    <path d="M9 4H4v5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
  {:else if name === 'zoomIn'}
    <circle cx="10.8" cy="10.8" r="6.8" />
    <path d="M15.7 15.7l4.3 4.3M10.8 8v5.6M8 10.8h5.6" />
  {:else if name === 'zoomOut'}
    <circle cx="10.8" cy="10.8" r="6.8" />
    <path d="M15.7 15.7l4.3 4.3M8 10.8h5.6" />
  {:else if name === 'grid'}
    <rect x="4" y="4" width="6.2" height="6.2" rx="1" />
    <rect x="13.8" y="4" width="6.2" height="6.2" rx="1" />
    <rect x="4" y="13.8" width="6.2" height="6.2" rx="1" />
    <rect x="13.8" y="13.8" width="6.2" height="6.2" rx="1" />
  {:else if name === 'snap'}
    <path d="M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4z" />
    <path d="M6 8h4M14 8h4" />
  {:else if name === 'chevronDown'}
    <path d="M6 9l6 6 6-6" />
  {:else if name === 'chevronRight'}
    <path d="M9 6l6 6-6 6" />
  {:else if name === 'info'}
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 7.6v.1" />
  {:else if name === 'warning'}
    <path d="M12 3.5l9 16H3z" />
    <path d="M12 9v4.5M12 17v.1" />
  {:else if name === 'check'}
    <path d="M5 12.5l4.2 4.2L19 7" />
  {:else if name === 'sliders'}
    <path d="M4 7h9M18 7h2M4 17h3M12 17h8" />
    <circle cx="15.5" cy="7" r="2.2" />
    <circle cx="9.5" cy="17" r="2.2" />
  {:else if name === 'display'}
    <rect x="3" y="4.5" width="18" height="12" rx="1.5" />
    <path d="M8 20.5h8M12 16.5v4" />
  {:else if name === 'keyboard'}
    <rect x="2.5" y="6" width="19" height="12" rx="2" />
    <path
      d="M6 10h.1M9.5 10h.1M13 10h.1M16.5 10h.1M6 13.4h.1M9.5 13.4h.1M13 13.4h.1M16.5 13.4h.1M8 16.2h8"
    />
  {:else if name === 'sprite'}
    <rect x="3" y="4.5" width="18" height="15" rx="2" />
    <circle cx="8.2" cy="9.4" r="1.6" />
    <path d="M4.2 17l4.8-4.6 3.2 2.9 2.8-2.4 4.8 4.1" />
  {:else if name === 'player'}
    <circle cx="12" cy="6" r="2.6" />
    <path d="M7.5 20.5v-4.2a4.5 4.5 0 0 1 4.5-4.5 4.5 4.5 0 0 1 4.5 4.5v4.2M9.5 14.5l2.5 2 2.5-2" />
  {:else if name === 'text'}
    <path d="M5 6.5V4.5h14v2M12 4.5v15M8.5 19.5h7" />
  {:else if name === 'tilemap'}
    <rect x="3" y="3" width="18" height="18" rx="1.8" />
    <path d="M9 3v18M15 3v18M3 9h18M3 15h18" />
  {:else if name === 'sound'}
    <path d="M4 9.5h4l4.5-4v13l-4.5-4H4z" />
    <path d="M16 9a4.5 4.5 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />
  {:else if name === 'api'}
    <path
      d="M8 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H16"
    />
    <path d="M9.5 9.5l5 5M14.5 9.5l-5 5" />
  {:else if name === 'control'}
    <path d="M12 3v18M3 12h18" />
    <path d="M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />
  {:else if name === 'group'}
    <rect x="3.5" y="3.5" width="11" height="11" rx="1.6" />
    <rect x="9.5" y="9.5" width="11" height="11" rx="1.6" />
  {:else if name === 'events'}
    <path d="M4 5.5h9M4 10h7M4 14.5h5" />
    <path d="M14.5 3.5l-3.2 7h4.2L12.5 20.5l6.8-9h-4.1z" />
  {/if}
</svg>

<style>
  .ui-icon {
    display: block;
    flex: none;
  }
</style>
