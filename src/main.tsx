import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { UpdatePrompt } from './components/UpdatePrompt'
import { isFirebaseConfigured, loadCloud } from './data/config'
import './index.css'
import { applyTheme, watchSystemTheme } from './utils/theme'

applyTheme()
watchSystemTheme()

/* Start fetching the Firebase chunk now instead of after the first render; useSession reuses it. */
if (isFirebaseConfigured) void loadCloud().catch(() => {})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    {/* Outside App so the service worker registers even on the login screen. */}
    <UpdatePrompt />
  </StrictMode>,
)
