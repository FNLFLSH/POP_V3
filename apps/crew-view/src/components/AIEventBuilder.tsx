import { useState, useRef, useEffect } from 'react'
import VenueCanvas from './VenueCanvas'
import InventoryPanel from './InventoryPanel'
import { useEventStore } from '../store/eventStore'
import { useObjectStore } from '../store/objectStore'
import { useRoleStore } from '../store/roleStore'
import { ObjectType } from '../types/object'
import './AIEventBuilder.css'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface AIEventBuilderProps {
  onBackToHome?: () => void
}

export default function AIEventBuilder({ onBackToHome }: AIEventBuilderProps = {}) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: "Hi! I'm your POP venue assistant. Describe your space and I'll build it out — room by room. What kind of venue is this?",
      timestamp: new Date()
    }
  ])
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [chatCollapsed, setChatCollapsed] = useState(false)
  const [chatPos, setChatPos] = useState<{ x: number; y: number } | null>(null)
  const [inventoryItems, setInventoryItems] = useState<any[]>([])
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const islandRef = useRef<HTMLDivElement>(null)
  const dragState = useRef({ dragging: false, ox: 0, oy: 0 })

  const handleIslandDragStart = (e: React.MouseEvent) => {
    // Don't interfere with the collapse toggle button itself
    if ((e.target as HTMLElement).closest('.chat-island-toggle')) return
    e.preventDefault()
    const rect = islandRef.current?.getBoundingClientRect()
    if (!rect) return
    dragState.current = { dragging: true, ox: e.clientX - rect.left, oy: e.clientY - rect.top }

    const onMove = (ev: MouseEvent) => {
      if (!dragState.current.dragging) return
      setChatPos({ x: ev.clientX - dragState.current.ox, y: ev.clientY - dragState.current.oy })
    }
    const onUp = () => {
      dragState.current.dragging = false
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }
  
  const currentEvent = useEventStore((state) => state.getCurrentEvent())
  const createEvent = useEventStore((state) => state.createEvent)
  const createObject = useObjectStore((state) => state.createObject)
  const createRole = useRoleStore((state) => state.createRole)

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    // Focus input on mount
    inputRef.current?.focus()
  }, [])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputValue.trim() || isTyping) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue.trim(),
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setIsTyping(true)

    // Simulate AI response (in production, this would call an AI API)
    setTimeout(() => {
      const response = generateAIResponse(userMessage.content, currentEvent)
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.text,
        timestamp: new Date()
      }
      
      setMessages(prev => [...prev, assistantMessage])
      setIsTyping(false)

      // Execute any actions from the AI response
      if (response.actions) {
        executeActions(response.actions)
      }
    }, 1000 + Math.random() * 1000) // Simulate thinking time
  }

  const generateAIResponse = (userInput: string, event: any): { text: string; actions?: any[] } => {
    // Access addItemToInventory from closure
    const addItem = (type: ObjectType, name: string, icon: string, category: string) => {
      addItemToInventory(type, name, icon, category)
    }
    const input = userInput.toLowerCase()
    const actions: any[] = []

    // Create event if it doesn't exist
    if (!event && (input.includes('event') || input.includes('create') || input.includes('planning'))) {
      const eventName = extractEventName(userInput) || 'My Event'
      const newEvent = createEvent(eventName, new Date())
      return {
        text: `Great! I've created "${eventName}" for you. What would you like to add to this event? You can add venues, vendors, stages, or any other elements.`,
        actions: [{ type: 'event_created', event: newEvent }]
      }
    }

    // Handle object creation
    if (input.includes('add') || input.includes('create') || input.includes('place')) {
      if (input.includes('bar') || input.includes('bartender')) {
        if (event) {
          addItem('bartender_station', 'Bar Station', '🍸', 'Vendors')
          const obj = createObject(event.id, 'bartender_station', [0, 0.5, 0])
          actions.push({ type: 'object_created', object: obj })
          return {
            text: "Perfect! I've added a bartender station to your inventory and placed one in your venue. You can drag more from the inventory panel on the left.",
            actions
          }
        }
      }
      if (input.includes('vendor') || input.includes('booth')) {
        if (event) {
          addItem('vendor_booth', 'Vendor Booth', '🏪', 'Vendors')
          const obj = createObject(event.id, 'vendor_booth', [2, 0.5, 0])
          actions.push({ type: 'object_created', object: obj })
          return {
            text: "Great! I've added a vendor booth to your inventory. Drag more from the left panel to add additional booths.",
            actions
          }
        }
      }
      if (input.includes('stage') || input.includes('performance')) {
        if (event) {
          addItem('performance_slot', 'Performance Stage', '🎤', 'Entertainment')
          const obj = createObject(event.id, 'performance_slot', [-2, 0.5, 0])
          actions.push({ type: 'object_created', object: obj })
          return {
            text: "Excellent! I've added a performance stage to your inventory. This is where your artists will perform.",
            actions
          }
        }
      }
      if (input.includes('ticket') || input.includes('entry')) {
        if (event) {
          addItem('ticketing_station', 'Ticket Booth', '🎫', 'Entry')
          const obj = createObject(event.id, 'ticketing_station', [-4, 0.5, 0])
          actions.push({ type: 'object_created', object: obj })
          return {
            text: "Perfect! I've added a ticketing station to your inventory for entry management.",
            actions
          }
        }
      }
    }

    // Handle role creation
    if (input.includes('role') || input.includes('staff') || input.includes('need')) {
      if (event) {
        if (input.includes('vendor') || input.includes('seller')) {
          const role = createRole(event.id, 'vendor')
          actions.push({ type: 'role_created', role })
          return {
            text: "I've created a vendor role for your event. They'll be able to manage their booth and sales.",
            actions
          }
        }
        if (input.includes('door') || input.includes('ticket') || input.includes('entry')) {
          const role = createRole(event.id, 'door')
          actions.push({ type: 'role_created', role })
          return {
            text: "Perfect! I've added a door/ticket scanner role. They'll handle entry and ticket validation.",
            actions
          }
        }
      }
    }

    // Default responses
    if (!event) {
      return {
        text: "Let's start by creating an event! What would you like to call it?"
      }
    }

    return {
      text: "I understand! How can I help you build out your event? You can ask me to add venues, staff roles, equipment, or anything else you need."
    }
  }

  const extractEventName = (input: string): string | null => {
    // Simple extraction - look for quoted text or common patterns
    const quoted = input.match(/"([^"]+)"/) || input.match(/'([^']+)'/)
    if (quoted) return quoted[1]
    
    // Look for "event called X" or "event named X"
    const patterns = [
      /event (?:called|named|titled) (\w+)/i,
      /create (?:an? )?event (?:called )?(\w+)/i,
      /planning (?:an? )?(\w+)/i
    ]
    
    for (const pattern of patterns) {
      const match = input.match(pattern)
      if (match) return match[1]
    }
    
    return null
  }

  const executeActions = (actions: any[]) => {
    actions.forEach(action => {
      // Actions are already executed in generateAIResponse
      // This is here for future real-time updates
    })
  }

  const handleTransitionComplete = (venueName: string) => {
    const message: Message = {
      id: Date.now().toString(),
      role: 'assistant',
      content: `Your venue is live — welcome to ${venueName}! You can now explore your space in 3D.`,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, message])
  }

  const handleDragStart = (item: any, e: React.DragEvent) => {
    // Visual feedback
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault()
    if (!currentEvent) {
      const message: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: "Let's create an event first! Try saying something like 'I'm planning a music festival'.",
        timestamp: new Date()
      }
      setMessages(prev => [...prev, message])
      return
    }

    try {
      const item = JSON.parse(e.dataTransfer.getData('application/json'))
      
      // Calculate drop position in 3D space (simplified - center of canvas for now)
      // In production, this would use proper 3D raycasting
      const rect = canvasRef.current?.getBoundingClientRect()
      if (!rect) return

      // Convert screen coordinates to normalized coordinates, then to 3D space
      const normalizedX = (e.clientX - rect.left) / rect.width
      const normalizedY = (e.clientY - rect.top) / rect.height
      
      // Map to 3D coordinates (assuming 20x20 venue)
      const x = (normalizedX - 0.5) * 20
      const z = (normalizedY - 0.5) * 20

      // Create object at drop position
      const newObject = createObject(currentEvent.id, item.type, [x, 0.5, z])
      
      // Add message about the action
      const message: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: `I've placed a ${item.name} at that location. You can drag it around in the 3D space to reposition it.`,
        timestamp: new Date()
      }
      setMessages(prev => [...prev, message])
    } catch (error) {
      console.error('Error handling drop:', error)
    }
  }

  const handleCanvasDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  // Add items to inventory based on AI conversation
  const addItemToInventory = (type: ObjectType, name: string, icon: string, category: string) => {
    const newItem = {
      id: `inv-${type}-${Date.now()}`,
      type,
      name,
      icon,
      category
    }
    setInventoryItems(prev => {
      // Check if item already exists
      if (prev.some(item => item.type === type)) {
        return prev
      }
      return [...prev, newItem]
    })
  }

  return (
    <div className="ai-event-builder">
      <button 
        className="pop-logo-button"
        onClick={onBackToHome}
        aria-label="Back to home"
      >
        <span className="logo-letter">P</span>
        <span className="logo-letter">O</span>
        <span className="logo-letter">P</span>
      </button>

      <InventoryPanel onDragStart={handleDragStart} inventoryItems={inventoryItems} />

      {/* Canvas — full screen */}
      <div className="canvas-container" ref={canvasRef} onDrop={handleCanvasDrop} onDragOver={handleCanvasDragOver}>
        <VenueCanvas
          initialMode="2d"
          onTransitionComplete={handleTransitionComplete}
        />
      </div>

      {/* Floating chat island */}
      <div
        ref={islandRef}
        className={`chat-island ${chatCollapsed ? 'collapsed' : ''}`}
        style={chatPos ? { left: chatPos.x, top: chatPos.y, right: 'auto', bottom: 'auto' } : undefined}
      >
        <div
          className="chat-island-header"
          onMouseDown={handleIslandDragStart}
          onClick={() => setChatCollapsed(!chatCollapsed)}
        >
          <span className="chat-island-title">✦ POP Agent</span>
          <button className="chat-island-toggle" aria-label={chatCollapsed ? 'Expand' : 'Collapse'}>
            {chatCollapsed ? '▲' : '▼'}
          </button>
        </div>

        {!chatCollapsed && (
          <div className="messages-container">
            {messages.map((message) => (
              <div key={message.id} className={`message ${message.role}`}>
                <div className="message-content">
                  {message.content}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="message assistant typing">
                <div className="message-content">
                  <span className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}

        <form className="chat-input-container" onSubmit={handleSendMessage}>
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Describe your venue..."
            className="chat-input"
            disabled={isTyping}
          />
          <button
            type="submit"
            className="send-button"
            disabled={!inputValue.trim() || isTyping}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M2 21L23 12L2 3V10L17 12L2 14V21Z" fill="currentColor"/>
            </svg>
          </button>
        </form>
      </div>
    </div>
  )
}
