/**
 * BrandLogo: the ship with the three sails.
 *
 * Uses /logo-small.png from the public folder: /logo.jpeg shrunk to 192 px tall, which is sharp at every
 * size here. The full-size file is still used in ticket PDFs. Falls back to the name in text.
 *
 * Props:
 *   className  {string}   height of the picture, such as "h-14"
 *   onDark     {boolean}  white, for a dark ground. Elsewhere it turns white in dark mode only.
 */

import { useState } from 'react'

// Public-folder URL: Vite serves /public at the root, no hashing
const PUBLIC_LOGO = '/logo-small.png'

export default function BrandLogo({ className = 'h-12 lg:h-14', onDark = false }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <span className="font-display text-2xl">Bhumi Holidays</span>
  return (
    <img
      src={PUBLIC_LOGO}
      alt="Bhumi Holidays"
      width="178"
      height="192"
      onError={() => setFailed(true)}
      className={`w-auto object-contain ${className} ${onDark ? 'brightness-0 invert' : 'dark:brightness-0 dark:invert'}`}
    />
  )
}
