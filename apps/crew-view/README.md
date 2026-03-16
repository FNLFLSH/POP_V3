# POP Spatial Canvas MVP

Phase 1: UI-first spatial canvas foundation for POP event operating system.

## Tech Stack

- React (Vite)
- TypeScript
- React Three Fiber (R3F)
- Drei
- Zustand (with localStorage persistence)

## Setup

```bash
cd apps/spatial-canvas
npm install
npm run dev
```

The app will be available at `http://localhost:3001`

## Features

- ✅ 3D scene with orbit/zoom controls
- ✅ Roofless venue footprint (floor + 4 walls)
- ✅ Draggable spatial objects (bartender, vendor, ticketing)
- ✅ Object palette (left panel) to add objects
- ✅ Object inspector placeholder (right panel)
- ✅ Local state persistence (localStorage)

## Architecture

- `src/store/spatialStore.ts` - Zustand store with persistence
- `src/components/SpatialCanvas.tsx` - Main 3D scene
- `src/components/Venue.tsx` - Venue structure
- `src/components/SpatialObjectMesh.tsx` - Draggable objects
- `src/components/ObjectPalette.tsx` - Add object buttons
- `src/components/Layout.tsx` - Three-panel layout

## Next Steps

- Role overlay logic
- Status badge system
- Agent integration scaffold
- Backend wiring
