/** Signatures are stored as SVG path data inside a 300 x 90 box. */
export const SIGNATURE_VIEWBOX = '0 0 300 90'

function hash(text: string): number {
  let value = 2166136261
  for (let i = 0; i < text.length; i++) {
    value ^= text.charCodeAt(i)
    value = Math.imul(value, 16777619)
  }
  return value >>> 0
}

/** Deterministic handwriting-like stroke for seeded sample signatures. */
export function sampleSignature(name: string): string {
  let seed = hash(name)
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const letters = name.replace(/\s+/g, '').slice(0, 9)
  const step = 230 / Math.max(letters.length, 1)
  let x = 24
  let d = `M ${x} ${55 + random() * 8}`
  for (let i = 0; i < letters.length; i++) {
    const height = 18 + random() * 26
    const nextX = x + step
    d += ` C ${x + step * 0.2} ${48 - height}, ${x + step * 0.9} ${48 - height * 0.4}, ${x + step * 0.45} ${58}`
    d += ` S ${nextX - step * 0.1} ${62 + random() * 6}, ${nextX} ${52 + random() * 8}`
    x = nextX
  }
  d += ` M 30 ${70 + random() * 4} Q 150 ${62 + random() * 6}, 270 ${66 + random() * 4}`
  return d
}
