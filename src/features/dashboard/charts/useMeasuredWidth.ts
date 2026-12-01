import { useLayoutEffect, useRef, useState } from 'react'

/** Measures the container so SVG text stays at its real pixel size at every width. */
export function useMeasuredWidth<T extends HTMLElement>(fallback = 560) {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(fallback)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    setWidth(element.clientWidth || fallback)
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [fallback])

  return [ref, width] as const
}
