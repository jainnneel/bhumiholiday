/**
 * FloatingWhatsApp
 * A fixed bottom-right WhatsApp bubble that is visible on every page.
 * Expands to show quick-action chips on click (mobile-first).
 */

import { useState, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { waLink, WA_MSG_DOMESTIC, WA_MSG_INTERNATIONAL, BRAND } from '../utils/constants'

const ACTIONS = [
  {
    label: 'Domestic flights',
    icon:  'fa-plane',
    href:  waLink(WA_MSG_DOMESTIC),
    color: 'bg-brand-600 hover:bg-brand-700',
  },
  {
    label: 'International flights',
    icon:  'fa-globe',
    href:  waLink(WA_MSG_INTERNATIONAL),
    color: 'bg-purple-600 hover:bg-purple-700',
  },
  {
    label: 'General enquiry',
    icon:  'fa-headset',
    href:  waLink(),
    color: 'bg-gray-700 hover:bg-gray-800',
  },
]

/** Elements the bubble must never cover: the fields and buttons of forms, and anything marked data-avoid-fab. */
const AVOID_SELECTOR = '[data-avoid-fab], form :is(input, select, textarea, button)'
const OVERLAP_MARGIN = 8 // px of breathing room around the bubble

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

  // A tap anywhere else closes the options, and so does Escape, which gives the focus back to the bubble.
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

  // Fade the bubble out while it would sit on top of a primary action button —
  // on phones it covered the right edge of "Search Flights" on /search. Checked
  // on scroll, resize and DOM changes (modals mounting), throttled to one frame.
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
  }, [])

  const hidden = covering && !open
  if (/^\/(admin|agent)(\/|$)/.test(pathname)) return null // these areas have their own way to reach us

  return (
    <div
      ref={areaRef}
      className={`fixed bottom-5 right-4 sm:right-6 z-[300] flex flex-col items-end gap-3 transition-opacity duration-200
        ${hidden ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
      aria-hidden={hidden || undefined}
    >

      {/* Action chips */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0,  scale: 1      }}
            exit={{    opacity: 0, y: 12, scale: 0.92   }}
            transition={{ duration: 0.2 }}
            className="flex flex-col items-end gap-2"
          >
            {/* tooltip */}
            <p className="text-xs font-semibold text-white bg-gray-900/80 backdrop-blur-sm px-3 py-1 rounded-full mb-1">
              How can we help?
            </p>
            {ACTIONS.map((a) => (
              <a
                key={a.label}
                href={a.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className={`flex items-center gap-2.5 text-white text-sm font-semibold px-4 py-3 rounded-2xl shadow-lg transition-all ${a.color}`}
              >
                <i className={`fas ${a.icon} text-sm`} />{a.label}
              </a>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main bubble */}
      <motion.button
        ref={bubbleRef}
        tabIndex={hidden ? -1 : 0}
        onClick={() => setOpen(!open)}
        whileHover={{ scale: 1.08 }}
        whileTap={{   scale: 0.94 }}
        className={`
          w-14 h-14 rounded-full shadow-2xl flex items-center justify-center
          bg-[#25d366] hover:bg-[#1ebe5d] text-white transition-colors
          ring-4 ring-white/25
        `}
        aria-label={open ? 'Close WhatsApp options' : 'Chat on WhatsApp'}
        aria-expanded={open}
      >
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <motion.i
              key="close"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0,   opacity: 1 }}
              exit={{    rotate: 90,  opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fas fa-times text-xl"
            />
          ) : (
            <motion.i
              key="wa"
              initial={{ rotate: 90,  opacity: 0 }}
              animate={{ rotate: 0,   opacity: 1 }}
              exit={{    rotate: -90, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fab fa-whatsapp text-2xl"
            />
          )}
        </AnimatePresence>
      </motion.button>

      {/* pulse ring when closed */}
      {!open && (
        <span className="absolute bottom-0 right-0 w-14 h-14 rounded-full bg-[#25d366] opacity-30 animate-ping pointer-events-none" />
      )}
    </div>
  )
}
