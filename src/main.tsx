import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { ConfirmLinkPage } from './components/ConfirmLinkPage'
import { linkToken } from './lib/confirm'
import { purgeLegacyLocalData } from './lib/store'

purgeLegacyLocalData()

// Link personale della mail (#/conferma/<codice>): pagina a sé, senza accesso
const token = linkToken(location.hash)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {token ? <ConfirmLinkPage token={token} /> : <App />}
  </StrictMode>,
)
