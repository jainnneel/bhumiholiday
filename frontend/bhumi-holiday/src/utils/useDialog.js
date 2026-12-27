import { useEffect, useRef } from 'react'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])'

/**
 * What a dialog over the page has to do: take the focus, keep Tab inside, close on Escape, stop the
 * page behind from scrolling, and give the focus back when it closes.
 *
 * @param {() => void} onClose
 * @returns ref for the dialog element, which also needs tabIndex={-1}
 */
export default function useDialog(onClose) {
  const ref = useRef(null)
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })

  useEffect(() => {
    const dialog = ref.current
    const openedFrom = document.activeElement
    if (!dialog.contains(openedFrom)) dialog.focus({ preventScroll: true })

    const { style } = document.body
    const before = { overflow: style.overflow, paddingRight: style.paddingRight }
    const scrollbar = window.innerWidth - document.documentElement.clientWidth
    style.overflow = 'hidden'
    if (scrollbar > 0) style.paddingRight = `${scrollbar}px` // or the page behind jumps sideways

    const onKeyDown = (e) => {
      if (e.key === 'Escape') { close.current(); return }
      if (e.key !== 'Tab') return
      const items = [...dialog.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null)
      const first = items[0]
      const last = items.at(-1)
      const active = document.activeElement
      const outside = !dialog.contains(active)
      if (e.shiftKey ? outside || active === first || active === dialog : outside || active === last) {
        e.preventDefault()
        ;(e.shiftKey ? last : first)?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      Object.assign(style, before)
      if (openedFrom?.isConnected) openedFrom.focus({ preventScroll: true })
    }
  }, [])

  return ref
}
