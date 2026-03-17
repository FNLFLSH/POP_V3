import { useState } from 'react'
import AIEventBuilder from './components/AIEventBuilder'
import IntroScreen from './components/IntroScreen'
import DesignLabs from './components/DesignLabs'
import SettingsPage from './components/SettingsPage'
import AboutPage from './components/AboutPage'
import { useRealtime } from './hooks/useRealtime'
import { useEventStore } from './store/eventStore'

type View = 'intro' | 'builder' | 'design-labs' | 'settings' | 'about'

function App() {
  const [view, setView] = useState<View>('intro')
  const currentEvent = useEventStore((state) => state.getCurrentEvent())

  useRealtime(currentEvent?.id || null)

  if (view === 'intro') {
    return (
      <IntroScreen
        onEnter={() => setView('builder')}
        onDesignLabs={() => setView('design-labs')}
        onSettings={() => setView('settings')}
        onAbout={() => setView('about')}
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

  if (view === 'settings') {
    return <SettingsPage onBack={() => setView('intro')} />
  }

  if (view === 'about') {
    return <AboutPage onBack={() => setView('intro')} />
  }

  return <AIEventBuilder onBackToHome={() => setView('intro')} />
}

export default App
