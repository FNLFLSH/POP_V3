# Design Labs — Work Queue

> Focus: Wire crew-view to real backend, replace mock AI with Claude streaming, agent-first UX, polish UI throughout.

---

## Priority 1 — Connect Real AI (The Signature Feature)

### 1a. Claude streaming endpoint in esm-api
- [ ] Add `POST /agent/build-venue` to esm-api
- [ ] Accept conversation history + current canvas state
- [ ] Stream Claude responses using Anthropic SDK (SSE)
- [ ] Claude outputs structured JSON actions alongside natural language:
  ```json
  { "action": "add_room", "name": "Studio A", "type": "studio_room", "width": 200, "height": 150 }
  { "action": "resize_room", "id": "...", "width": 250 }
  { "action": "assign_role", "room": "Studio A", "role": "House Engineer" }
  ```
- [ ] Add `ANTHROPIC_API_KEY` to esm-api `.env`

### 1b. Replace mock AI in AIEventBuilder.tsx
- [ ] Replace `generateAIResponse()` keyword matching with real SSE fetch to `/agent/build-venue`
- [ ] Stream text tokens into the chat bubble as they arrive (typing feel)
- [ ] Parse structured action tokens mid-stream → apply to canvas in real time
- [ ] Agent greets with context: "Tell me about your space — rooms, purpose, vibe"
- [ ] Agent asks smart follow-ups: size comparisons, equipment needs, role setup

### 1c. Design Labs agent entry point
- [ ] When "Use Template" is clicked → pre-load template rooms into canvas before entering Builder
- [ ] Agent greets with context: "I've loaded Ndstry ATL as your starting point — want to customize it?"
- [ ] When "Start from Scratch" → blank canvas, agent starts the interview

---

## Priority 2 — Wire crew-view → esm-api

### 2a. API service layer in crew-view
- [ ] Create `src/services/api.ts` — base fetch wrapper (handles auth headers, base URL, errors)
- [ ] Base URL: `http://localhost:5100` (dev) from `.env`

### 2b. Replace localStorage in eventStore
- [ ] `createEvent()` → `POST /event`
- [ ] `getCurrentEvent()` → `GET /event/:id` on load
- [ ] `updateEvent()` → `PATCH /event/:id`
- [ ] Keep localStorage as optimistic cache, sync with API

### 2c. Replace localStorage in objectStore
- [ ] `createObject()` → `POST /event/:id/objects`
- [ ] `updateObject()` → `PATCH /event/:id/objects/:objId`
- [ ] `deleteObject()` → `DELETE /event/:id/objects/:objId`

### 2d. Replace localStorage in roleStore
- [ ] `createRole()` → `POST /event/:id/roles`
- [ ] Fetch roles on event load

### 2e. Add venue routes to esm-api
- [ ] `GET /venues` — list all venues (with is_template filter)
- [ ] `GET /venues/:id` — full venue with rooms
- [ ] `POST /venues` — create new venue
- [ ] `PATCH /venue-rooms/:id` — update room position/size (drag & resize)
- [ ] `POST /venue-rooms` — add room to venue

---

## Priority 3 — Real-time WebSocket

### 3a. WebSocket server in esm-api
- [ ] Add `ws` package to esm-api
- [ ] Implement `WS /ws/events/:eventId/live`
- [ ] Broadcast: `object_updated`, `object_state_changed`, `action_dispatched`, `room_status_changed`
- [ ] Track connected clients per event room

### 3b. Connect realtimeService.ts
- [ ] Point `realtimeService` at `ws://localhost:5100/ws/events/:id/live`
- [ ] Test live canvas sync across two browser tabs
- [ ] Rod's owner view gets a `role_view=owner` param → shows all data overlays

---

## Priority 4 — UI Polish (ongoing, fix as we go)

### Canvas
- [ ] Drag handles on room corners for resize (currently no visual affordance)
- [ ] Room label renders inside the box (not just tooltip)
- [ ] Status color ring on each room (green=available, amber=occupied, red=needs_attention)
- [ ] Snap-to-grid while dragging

### Design Labs
- [ ] Template card visual: render actual room shapes (rectangles) not random dots
- [ ] Add a "Preview" hover state that shows room names
- [ ] Skeleton loader while templates load from API
- [ ] Empty state when category filter returns 0 results

### Role Views
- [ ] HostView: wire live session data (who's in Studio A, session end time countdown)
- [ ] BartenderView: connect to real bar sales data
- [ ] VendorView: connect booth setup checklist to venue_needs table
- [ ] All views: replace hardcoded mock data with API calls

### Intro Screen
- [ ] Tab bar active state should persist on navigation (currently resets)
- [ ] Add subtle entrance animation on first load

---

## Priority 5 — Auth + Role Assignment

- [ ] esm-api auth middleware (reuse JWT from main `services/api`)
- [ ] Venue invite flow: owner sends invite link → recipient lands in their role view
- [ ] `venue_role_assignments` status: pending → active on accept
- [ ] Role selector in crew-view: if user has an assignment, skip RoleSelector and go straight to their view

---

## Env Vars Needed

```
# services/esm-api/.env
DATABASE_URL=...
ESM_PORT=5100
ANTHROPIC_API_KEY=sk-ant-...

# apps/crew-view/.env
VITE_ESM_API_URL=http://localhost:5100
VITE_WS_URL=ws://localhost:5100
```

---

## Branch Strategy

All work on `main` for now. When Priority 2 (API wiring) begins, consider a `feature/api-integration` branch to avoid breaking the working mock state while connecting the real backend.
