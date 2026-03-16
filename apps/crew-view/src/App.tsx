import { useState } from 'react'
import AIEventBuilder from './components/AIEventBuilder'
import IntroScreen from './components/IntroScreen'
import DesignLabs from './components/DesignLabs'
import { useRealtime } from './hooks/useRealtime'
import { useEventStore } from './store/eventStore'

type View = 'intro' | 'builder' | 'design-labs'

function App() {
  const [view, setView] = useState<View>('intro')
  const currentEvent = useEventStore((state) => state.getCurrentEvent())

  useRealtime(currentEvent?.id || null)

  if (view === 'intro') {
    return (
      <IntroScreen
        onEnter={() => setView('builder')}
        onDesignLabs={() => setView('design-labs')}
      />
    )
  }

  if (view === 'design-labs') {
    return (
      <DesignLabs
        onBack={() => setView('intro')}
        onStartBuilding={() => setView('builder')}
      />
    )
  }

  return <AIEventBuilder onBackToHome={() => setView('intro')} />
}

export default App
