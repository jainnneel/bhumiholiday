import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import AppRoot from './AppRoot'
import './index.css'

const container = document.getElementById('root')

// Public pages arrive with their content already in the HTML (scripts/prerender.mjs),
// so React takes that over. Login, dashboard and `npm run dev` start from an empty root.
const prerendered = container.hasChildNodes()

const app = (
  <BrowserRouter>
    <AppRoot prerendered={prerendered} />
  </BrowserRouter>
)

if (prerendered) hydrateRoot(container, app)
else             createRoot(container).render(app)

// Not with index.css, which the first text has to wait for. See scripts/icons.mjs.
import('./icon-images.css')
