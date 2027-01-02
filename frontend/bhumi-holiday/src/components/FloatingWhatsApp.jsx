/**
 * FloatingWhatsApp
 * A round button in the corner of every public page. It opens three topics, each with a message ready.
 */

import { useState, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { waLink, WA_MSG_DOMESTIC, WA_MSG_GENERAL, WA_MSG_INTERNATIONAL } from '../utils/constants'

const ACTIONS = [
  { label: 'Domestic flights',      href: waLink(WA_MSG_DOMESTIC) },
  { label: 'International flights', href: waLink(WA_MSG_INTERNATIONAL) },
  { label: 'General enquiry',       href: waLink(WA_MSG_GENERAL) },
]

/**
 * What the button must never cover: anything that can be pressed or filled in. It used to spare forms only,
 * and lay over the copy buttons of our bank details and the ticket downloads.
 */
const AVOID_SELECTOR = '[data-avoid-fab], :is(main, footer, [role=dialog]) :is(a, button, input, select, textarea)'
const OVERLAP_MARGIN = 8 // px of breathing room around the button

function rectsOverlap(a, b, margin) {
  return a.left - margin < b.right && a.right + margin > b.left &&
         a.top  - margin < b.bottom && a.bottom + margin > b.top
}

export default function FloatingWhatsApp() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [covering, setCovering] = useState(false)
  const areaRef = useRef(null)
  const bubbleRef = useRef(null)

  // A tap anywhere else closes the options, and so does Escape, which gives the focus back to the button.
  useEffect(() => {
    if (!open) return undefined
    const onPointerDown = (e) => { if (!areaRef.current?.contains(e.target)) setOpen(false) }
    const onKeyDown = (e) => { if (e.key === 'Escape') { setOpen(false); bubbleRef.current?.focus() } }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  // Fades out while it would lie on something. Checked on scroll, resize and changes of the page,
  // at most once per frame.
  useEffect(() => {
    let frame = 0
    const check = () => {
      frame = 0
      const bubble = bubbleRef.current?.getBoundingClientRect()
      if (!bubble) return
      const hit = [...document.querySelectorAll(AVOID_SELECTOR)].some((el) => {
        const r = el.getBoundingClientRect()
        return r.width > 0 && r.height > 0 && rectsOverlap(bubble, r, OVERLAP_MARGIN)
      })
      setCovering(hit)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(check) }

    schedule()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    const observer = new MutationObserver(schedule)
    observer.observe(document.body, { childList: true, subtree: true })
    return () => {
      if (frame) cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      observer.disconnect()
    }
  }, [pathname])

  const hidden = covering && !open
  if (/^\/(admin|agent)(\/|$)/.test(pathname)) return null // these areas have their own way to reach us

  return (
    <aside
      aria-label="WhatsApp"
      ref={areaRef}
      className={`fixed bottom-4 right-4 sm:right-6 z-[60] flex flex-col items-end gap-2 transition-opacity
        ${hidden ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
      aria-hidden={hidden || undefined}
    >
      {open && (
        <ul className="pop w-60 divide-y divide-line">
          {ACTIONS.map(({ label, href }) => (
            <li key={label}>
              <a href={href} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}
                className="flex items-center min-h-[48px] px-4 text-base font-semibold hover:bg-paper-2">{label}</a>
            </li>
          ))}
        </ul>
      )}
      <button
        ref={bubbleRef}
        type="button"
        tabIndex={hidden ? -1 : 0}
        onClick={() => setOpen(!open)}
        aria-label={open ? 'Close WhatsApp options' : 'Chat on WhatsApp'}
        aria-expanded={open}
        className="w-14 h-14 rounded-full shadow-pop bg-whatsapp hover:bg-whatsapp-2 text-whatsapp-on text-2xl transition-colors"
      >
        <i className={open ? 'fas fa-times text-xl' : 'fab fa-whatsapp'} />
      </button>
    </aside>
  )
}
