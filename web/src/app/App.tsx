import '@fontsource-variable/geist'
import '@fontsource/instrument-serif/400-italic.css'
import '@livekit/components-styles'
import { Toaster } from '@/shared/ui/Toaster'
import './styles/index.css'
import { AppRouter } from './router/AppRouter'

export function App() {
  return (
    <>
      <AppRouter />
      <Toaster />
    </>
  )
}
