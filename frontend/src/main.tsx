import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/index.css'
import App from '@/App'
import { refreshSession } from '@/store/useCreditStore'

const root = createRoot(document.getElementById('root')!)

async function start() {
  try {
    await refreshSession()
    const refresh = () => {
      if (!document.hidden) void refreshSession().catch(() => {})
    }
    window.addEventListener('focus', refresh)
    window.setInterval(refresh, 30000)
    root.render(<StrictMode><App /></StrictMode>)
  } catch {
    root.render(<main role="alert">The portal could not connect. <button onClick={start}>Retry</button></main>)
  }
}

void start()
