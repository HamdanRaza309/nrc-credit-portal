import { FilePlus2 } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { ButtonLink } from '@/components/ui'
import { formatDhs } from '@ilgc/credit-domain/format'
import { scopeLabel } from '@ilgc/credit-domain/workflow'
import { useSignedInUser, useVisibleApplications } from '@/store/useCreditStore'
import { ApplicationsTable } from './ApplicationsTable'

export function ApplicationsPage() {
  const user = useSignedInUser()
  const applications = useVisibleApplications(user)
  const total = applications.reduce((sum, app) => sum + app.amountRequested, 0)

  return (
    <>
      <PageHeader
        title="Credit applications"
        subline={`Application for Credit Facility, form QMS-NRC/CCFAF-F06. ${applications.length} ${applications.length === 1 ? 'application' : 'applications'}, Dhs ${formatDhs(total)} requested in total.`}
        actions={
          user.role === 'customer' && (
            <ButtonLink to="/applications/new" icon={<FilePlus2 className="size-4" strokeWidth={1.75} />}>
              New application
            </ButtonLink>
          )
        }
      />
      <ApplicationsTable user={user} applications={applications} title={scopeLabel(user)} description="Click any row to open the full application" />
    </>
  )
}
