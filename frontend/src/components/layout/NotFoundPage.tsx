import { Compass } from 'lucide-react'
import { ButtonLink } from '@/components/ui'

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md py-24 text-center">
      <Compass className="mx-auto size-6 text-muted" strokeWidth={1.5} />
      <h1 className="mt-4 text-xl font-semibold">This page doesn't exist</h1>
      <p className="mt-2 text-sm text-muted">The link may be mistyped. Head back to the overview to carry on.</p>
      <ButtonLink to="/" variant="outline" className="mt-6">
        Back to overview
      </ButtonLink>
    </div>
  )
}
