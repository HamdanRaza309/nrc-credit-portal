import type { Transition } from 'motion/react'

/** Critically damped: Apple's default for UI that the user did not throw. */
export const SPRING_UI: Transition = { type: 'spring', bounce: 0, duration: 0.35 }

/** Slightly snappier, for small popovers and indicators. */
export const SPRING_SNAPPY: Transition = { type: 'spring', bounce: 0, duration: 0.25 }
