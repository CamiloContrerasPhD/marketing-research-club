import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { activarFoco, activarMovimiento } from './lib/movimiento'

// Antes del primer pintado, para que lo que entra con movimiento no parpadee.
activarMovimiento()
activarFoco()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
