// Pale identity tints, spread round the colour wheel. Identity only, never data.
const TINTS = [
  'bg-[#e3f1e8] text-[#1f5135]',
  'bg-[#e4ecf8] text-[#1d3f73]',
  'bg-[#f6ebdf] text-[#6b3d12]',
  'bg-[#f5e3e6] text-[#7a1f30]',
  'bg-[#e2f2f1] text-[#145452]',
  'bg-[#f1efdc] text-[#5a4f0f]',
]

function tintFor(key: string): string {
  let sum = 0
  for (let i = 0; i < key.length; i++) sum = (sum * 31 + key.charCodeAt(i)) >>> 0
  return TINTS[sum % TINTS.length]
}

function initials(name: string): string {
  const parts = name.split(' ').filter(Boolean)
  return `${parts[0]?.[0] ?? ''}${parts.at(-1)?.[0] ?? ''}`.toUpperCase()
}

interface PersonAvatarProps {
  name: string
  id?: string
  size?: 'sm' | 'md' | 'lg'
}

const SIZE_CLASS = { sm: 'size-6 text-[11px]', md: 'size-8 text-xs', lg: 'size-10 text-sm' }

export function PersonAvatar({ name, id = name, size = 'md' }: PersonAvatarProps) {
  return (
    <span className={`inline-flex flex-none items-center justify-center rounded-full font-semibold ${SIZE_CLASS[size]} ${tintFor(id)}`} aria-hidden>
      {initials(name)}
    </span>
  )
}
