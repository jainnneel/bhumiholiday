import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/**
 * False while the page's static HTML is being produced or taken over by React,
 * true from then on. Use it for anything the build cannot know (today's date,
 * localStorage): the first browser render has to match the static HTML exactly.
 */
export default function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false)
}
