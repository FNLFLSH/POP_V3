import { useState } from 'react'
import AIEventBuilder from './components/AIEventBuilder'
import IntroScreen from './components/IntroScreen'
import { useRealtime } from './hooks/useRealtime'
import { useEventStore } from './store/eventStore'

function App() {
  const [showIntro, setShowIntro] = useState(true)
  const currentEvent = useEventStore((state) => state.getCurrentEvent())
  
  // Initialize real-time connection for current event
  useRealtime(currentEvent?.id || null)

  const handleEnter = () => {
    setShowIntro(false)
  }

  const handleBackToHome = () => {
    setShowIntro(true)
  }

  if (showIntro) {
    return <IntroScreen onEnter={handleEnter} />
  }

  return <AIEventBuilder onBackToHome={handleBackToHome} />
}

export default App
