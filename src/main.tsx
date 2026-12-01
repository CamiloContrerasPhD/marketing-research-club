import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { activarFoco, activarMovimiento } from './lib/movimiento'
import { activarSeguimiento } from './lib/seguimiento'

// Antes del primer pintado, para que lo que entra con movimiento no parpadee.
activarMovimiento()
activarFoco()
// Qué secciones se miran y qué se toca; solo envía si el visitante aceptó la analítica.
activarSeguimiento()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
