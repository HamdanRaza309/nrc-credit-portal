import { useLayoutEffect, useRef, useState } from 'react'

/** Measures the container so SVG text stays at its real pixel size at every width (height for charts that fill their card). */
export function useMeasuredWidth<T extends HTMLElement>(fallback = 560) {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(fallback)
  const [height, setHeight] = useState(0)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    setWidth(element.clientWidth || fallback)
    setHeight(element.clientHeight)
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.round(entry.contentRect.width))
      setHeight(Math.round(entry.contentRect.height))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [fallback])

  return [ref, width, height] as const
}
