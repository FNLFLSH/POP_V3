import { ReactNode } from 'react'
import './Layout.css'

interface LayoutProps {
  leftPanel: ReactNode
  centerCanvas: ReactNode
  rightPanel: ReactNode
}

export default function Layout({ leftPanel, centerCanvas, rightPanel }: LayoutProps) {
  return (
    <div className="layout">
      <div className="panel left-panel">
        {leftPanel}
      </div>
      <div className="panel center-canvas">
        {centerCanvas}
      </div>
      <div className="panel right-panel">
        {rightPanel}
      </div>
    </div>
  )
}
