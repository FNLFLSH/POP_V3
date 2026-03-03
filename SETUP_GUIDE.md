# POP ESM - AI-Orchestrated Event Operating System Setup Guide

## What We Built

### ✅ Backend (Complete)
- **MCP Server** with Anthropic Claude integration
- **Event Planner Agent** with comprehensive system prompt
- **14 MCP Tools** (createEvent, updateEvent, updateSpatialConfig, etc.)
- **WebSocket Agent Handler** for real-time chat
- **Tool Handlers** that wrap existing services

### ✅ iOS Frontend (Complete)
- **3D "POP" Intro Animation** using SceneKit
- **Dashboard** with 2-panel layout (iPad) or tabs (iPhone)
- **Chat Interface** (right panel)
- **World Panel** (left panel) with spatial viz, metrics, timeline
- **WebSocket Integration** for real-time updates

## Quick Start

### 1. Add API Key
```bash
cd services/api
echo "ANTHROPIC_API_KEY=sk-ant-your-key-here" >> .env
```

Get key at: https://console.anthropic.com/

### 2. Start Backend
```bash
npm run dev
```

### 3. Open iOS App
Open `apps/esm-ios/ESM/ESM.xcodeproj` in Xcode and press ⌘+R

## What You'll See

1. **3D "POP" intro** (2.5 seconds) - rotating block letters
2. **Dashboard** - 2 panels (iPad) or tabs (iPhone):
   - **Chat** (right): Talk to Event Planner Agent
   - **World** (left): See your event build in real-time

## Test the Chat

Type: "I want to throw a birthday party for 50 people"

Watch:
- Agent responds with questions
- Tool badges appear (createEvent, classifyEvent)
- World Panel updates (zones, metrics, timeline)

