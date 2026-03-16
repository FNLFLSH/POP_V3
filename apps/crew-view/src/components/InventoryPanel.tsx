import { useState, useRef, useEffect } from 'react'
import { useObjectStore } from '../store/objectStore'
import { useEventStore } from '../store/eventStore'
import { ObjectType } from '../types/object'
import './InventoryPanel.css'

interface InventoryItem {
  id: string
  type: ObjectType
  name: string
  icon: string
  category: string
}

interface InventoryPanelProps {
  onDragStart: (item: InventoryItem, event: React.DragEvent) => void
  inventoryItems?: InventoryItem[]
}

export default function InventoryPanel({ onDragStart, inventoryItems: externalItems }: InventoryPanelProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [position, setPosition] = useState({ x: 20, y: 20 })
  const [isMinimized, setIsMinimized] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const dragStartPos = useRef({ x: 0, y: 0 })

  const currentEvent = useEventStore((state) => state.getCurrentEvent())
  const objects = useObjectStore((state) => 
    currentEvent ? state.getObjectsByEvent(currentEvent.id) : []
  )

  // Smart inventory - populated based on what's been mentioned/created
  const [defaultItems] = useState<InventoryItem[]>([
    // Default items that are always available
    {
      id: 'inv-bartender',
      type: 'bartender_station',
      name: 'Bar Station',
      icon: '🍸',
      category: 'Vendors'
    },
    {
      id: 'inv-vendor',
      type: 'vendor_booth',
      name: 'Vendor Booth',
      icon: '🏪',
      category: 'Vendors'
    },
    {
      id: 'inv-ticketing',
      type: 'ticketing_station',
      name: 'Ticket Booth',
      icon: '🎫',
      category: 'Entry'
    }
  ])

  const inventoryItems = externalItems && externalItems.length > 0 
    ? [...defaultItems, ...externalItems]
    : defaultItems

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.inventory-item')) return
    setIsDragging(true)
    dragStartPos.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y
    }
  }

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return
      
      const newX = e.clientX - dragStartPos.current.x
      const newY = e.clientY - dragStartPos.current.y
      
      // Constrain to viewport
      const maxX = window.innerWidth - (panelRef.current?.offsetWidth || 300)
      const maxY = window.innerHeight - (panelRef.current?.offsetHeight || 400)
      
      setPosition({
        x: Math.max(0, Math.min(newX, maxX)),
        y: Math.max(0, Math.min(newY, maxY))
      })
    }

    const handleMouseUp = () => {
      setIsDragging(false)
    }

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging])

  // Group items by category
  const groupedItems = inventoryItems.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = []
    }
    acc[item.category].push(item)
    return acc
  }, {} as Record<string, InventoryItem[]>)

  const handleDragStart = (item: InventoryItem, e: React.DragEvent) => {
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('application/json', JSON.stringify(item))
    onDragStart(item, e)
  }

  return (
    <div 
      className={`inventory-panel ${isDragging ? 'dragging' : ''} ${isMinimized ? 'minimized' : ''}`}
      ref={panelRef}
      style={{
        position: 'fixed',
        left: `${position.x}px`,
        top: `${position.y}px`,
        zIndex: 1000
      }}
    >
      <div 
        className="inventory-header"
        onMouseDown={handleMouseDown}
      >
        <h3>Inventory</h3>
        <div className="header-actions">
          <span className="inventory-count">{inventoryItems.length} items</span>
          <button 
            className="minimize-btn"
            onClick={(e) => {
              e.stopPropagation()
              setIsMinimized(!isMinimized)
            }}
            aria-label={isMinimized ? 'Expand' : 'Minimize'}
          >
            {isMinimized ? '▲' : '▼'}
          </button>
        </div>
      </div>
      
      {!isMinimized && (

      <div className="inventory-content">
        {Object.entries(groupedItems).map(([category, items]) => (
          <div key={category} className="inventory-category">
            <div className="category-header">{category}</div>
            <div className="category-items">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="inventory-item"
                  draggable
                  onDragStart={(e) => handleDragStart(item, e)}
                >
                  <div className="item-icon">{item.icon}</div>
                  <div className="item-name">{item.name}</div>
                  <div className="item-count">
                    {objects.filter(o => o.type === item.type).length}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      )}
    </div>
  )
}

// Function to add items to inventory based on AI conversation
export const addToInventory = (type: ObjectType, name: string, icon: string, category: string) => {
  // This will be called by the AI builder when new items are mentioned
  return {
    id: `inv-${type}-${Date.now()}`,
    type,
    name,
    icon,
    category
  }
}
