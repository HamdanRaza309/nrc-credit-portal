import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react'
import { ArrowLeft, ArrowLeftRight, ArrowRight, Check, History, Send } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, Panel } from '@/components/ui'
import { ApplicationSummary } from '@/features/applications/ApplicationSummary'
import { SPRING_UI } from '@/lib/motion'
import { sampleForm } from '@ilgc/credit-domain/seed'
import { USERS } from '@ilgc/credit-domain/users'
import { useCreditStore, useDraft, useSignedInUser } from '@/store/useCreditStore'
import type { CreditApplication, CreditApplicationForm } from '@ilgc/credit-domain/credit'
import { createEmptyForm, withoutBlankRows } from '@ilgc/credit-domain/emptyForm'
import { CompanyStep, PeopleStep, ReferencesStep, RequestStep, TermsStep, type StepProps } from './steps'
import { STEPS, firstInvalidStep, validateStep, type StepKey } from '@ilgc/credit-domain/validation'

const STEP_VIEWS: Record<Exclude<StepKey, 'review'>, ComponentType<StepProps>> = {
  request: RequestStep,
  company: CompanyStep,
  people: PeopleStep,
  references: ReferencesStep,
  terms: TermsStep,
}

export function NewApplicationPage() {
  const user = useSignedInUser()
  const [params] = useSearchParams()
  const draftId = params.get('draft')
  const savedDraft = useDraft(draftId)
  if (user.role !== 'customer') return <CustomerOnlyNotice />
  if (draftId && !savedDraft) return <Navigate to={'/applications/' + encodeURIComponent(draftId)} replace />
  return <ApplicationWizard key={user.id + (draftId ?? '')} ownerId={user.id} savedDraft={savedDraft} />
}

function CustomerOnlyNotice() {
  const user = useSignedInUser()
  const switchUser = useCreditStore((state) => state.switchUser)
  const demo = useCreditStore(state => state.demo)
  const customers = USERS.filter((item) => item.role === 'customer')

  return (
    <>
      <PageHeader title="New credit application" subline="Credit applications are started by customers." />
      <Panel
        title="Only customers can start an application"
        description={`You are signed in as ${user.name}, ${user.title}. Approvers review applications after submission.`}
      >
        <ul className="flex flex-col gap-2">
          {demo && customers.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-raised px-4 py-3">
              <span className="min-w-0 leading-tight">
                <span className="block text-[13px] font-medium">{item.name}</span>
                <span className="block text-xs text-muted">{item.title}</span>
              </span>
              <Button
                variant="outline"
                size="sm"
                icon={<ArrowLeftRight className="size-3.5" strokeWidth={1.75} />}
                onClick={async () => {
                  if (!await switchUser(item.id)) return
                  toast(`Signed in as ${item.name}`, { description: item.title })
                }}
              >
                Sign in as {item.name.split(' ')[0]}
              </Button>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  )
}

function ApplicationWizard({ ownerId, savedDraft }: { ownerId: string; savedDraft?: CreditApplication }) {
  const demo = useCreditStore(state => state.demo)
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const saveDraft = useCreditStore((state) => state.saveDraft)
  const submitApplication = useCreditStore((state) => state.submitApplication)

  const revisionId = savedDraft?.status === 'returned_applicant' ? savedDraft.id : null
  const version = savedDraft?.history.length ?? 0
  const saveRevision = useCreditStore(state => state.saveRevision)
  const saveProgress = useCallback((value: CreditApplicationForm) => {
    if (revisionId) return saveRevision(revisionId, value, version)
    return saveDraft(value)
  }, [revisionId, version, saveRevision, saveDraft])
  const [form, setFormState] = useState<CreditApplicationForm>(() => savedDraft?.revisionDraft ?? savedDraft ?? createEmptyForm(ownerId))
  const [restored, setRestored] = useState(Boolean(savedDraft))
  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState(1)
  const [maxVisited, setMaxVisited] = useState(() => {
    if (!savedDraft) return 0
    const invalid = firstInvalidStep(savedDraft.revisionDraft ?? savedDraft)
    return invalid === -1 ? STEPS.length - 1 : invalid
  })
  const [showErrors, setShowErrors] = useState(false)
  const [savedAt, setSavedAt] = useState<string | null>(null)


  const edited = useRef(false)
  const submitted = useRef(false)
  const wizardRef = useRef<HTMLDivElement>(null)

  const currentStep = STEPS[step]
  const errors = showErrors ? validateStep(currentStep.key, form) : {}

  const setForm = useCallback((update: (current: CreditApplicationForm) => CreditApplicationForm) => {
    edited.current = true
    setSavedAt(null)
    setFormState(update)
  }, [])

  useEffect(() => {
    if (!edited.current || submitted.current) return
    let active = true
    const timer = setTimeout(async () => {
      if (!submitted.current && await saveProgress(form) && active) setSavedAt(new Date().toISOString())
    }, 250)
    return () => { active = false; clearTimeout(timer) }
  }, [form, saveProgress])

  const focusFirstError = (delay = 0) => {
    window.setTimeout(() => {
      const field = wizardRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')
      if (!field) return
      field.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' })
      field.focus({ preventScroll: true })
    }, delay)
  }

  const scrollToWizardTop = () => {
    const top = wizardRef.current?.getBoundingClientRect().top ?? 0
    if (top < 0) window.scrollTo({ top: window.scrollY + top - 80, behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  const goTo = (target: number) => {
    if (target === step) return
    if (target > step && Object.keys(validateStep(currentStep.key, form)).length) {
      setShowErrors(true)
      focusFirstError(16)
      return
    }
    if (STEPS[target].key === 'terms' && !form.undertaking.signerCompany && form.company.businessName) {
      setForm((current) => ({ ...current, undertaking: { ...current.undertaking, signerCompany: current.company.businessName } }))
    }
    setDirection(target > step ? 1 : -1)
    setStep(target)
    setMaxVisited((value) => Math.max(value, target))
    setShowErrors(false)
    scrollToWizardTop()
  }

  const handleSubmit = async () => {
    const invalid = firstInvalidStep(form)
    if (invalid !== -1) {
      setDirection(-1)
      setStep(invalid)
      setShowErrors(true)
      toast.error(`Some details are missing in ${STEPS[invalid].title.toLowerCase()}`)
      focusFirstError(400)
      return
    }
    if (submitted.current) return
    submitted.current = true
    const id = revisionId ? (await saveRevision(revisionId, form, version, true) && revisionId) : await submitApplication(withoutBlankRows(form))
    if (!id) submitted.current = false
    if (!id) return toast.error("Unable to submit this draft. Reopen the application and try again.")
    submitted.current = true
    toast.success(revisionId ? 'Resubmitted to your assigned salesperson' : 'Application submitted')
    navigate(`/applications/${id}`)
  }

  const startOver = async () => {
    const blank = { ...createEmptyForm(ownerId), formKey: form.formKey }
    if (!await saveDraft(blank)) return
    edited.current = false
    setFormState(blank)
    setRestored(false)
    setSavedAt(null)
    setDirection(-1)
    setStep(0)
    setMaxVisited(0)
    setShowErrors(false)
  }

  const isLast = step === STEPS.length - 1
  const StepView = currentStep.key === 'review' ? null : STEP_VIEWS[currentStep.key]

  const variants: Variants = {
    enter: (dir: number) => ({ x: reduceMotion ? 0 : dir * 32, opacity: 0 }),
    center: { x: 0, opacity: 1, transition: SPRING_UI },
    exit: (dir: number) => ({ x: reduceMotion ? 0 : dir * -32, opacity: 0, transition: { duration: 0.14 } }),
  }

  return (
    <>
      <PageHeader
        title={revisionId ? "Revise application " + revisionId : "New credit application"}
        subline="Fill in the customer's details from form QMS-NRC/CCFAF-F06. Your progress is saved to your account as you type."
      />

      {demo && step === 0 && !form.company.businessName && <Button variant="outline" className="mb-4" onClick={() => setForm(current => ({
        ...sampleForm(ownerId), formKey: current.formKey, division: current.division || 'National Readymix',
      }))}>Fill with dummy data</Button>}
      <AnimatePresence initial={false}>
        {revisionId && <Panel title="Requested corrections">{savedDraft?.history.at(-1)?.reason}</Panel>}
        {restored && !revisionId && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={SPRING_UI}
            className="overflow-hidden"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface px-4 py-3 text-[13px]">
              <span className="flex items-center gap-2 text-muted">
                <History className="size-4 flex-none" strokeWidth={1.6} />
                Your saved draft is ready to continue.
              </span>
              <button type="button" onClick={startOver} className="font-medium text-ink underline-offset-4 hover:underline">
                Start over
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div ref={wizardRef} className="grid gap-6 xl:grid-cols-[220px_minmax(0,1fr)] xl:gap-8">
        {/* Desktop step list */}
        <nav aria-label="Form steps" className="hidden self-start xl:sticky xl:top-6 xl:block">
          <ol className="flex flex-col gap-0.5">
            {STEPS.map((item, index) => {
              const current = index === step
              const reachable = index <= maxVisited
              const complete = !current && reachable && Object.keys(validateStep(item.key, form)).length === 0 && index < maxVisited
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => goTo(index)}
                    disabled={!reachable}
                    aria-current={current ? 'step' : undefined}
                    className={`flex w-full items-center gap-3 rounded-control px-2.5 py-2 text-left text-[13px] transition-colors ${current ? 'bg-surface ring-1 ring-line' : reachable ? 'hover:bg-active' : ''} disabled:cursor-default`}
                  >
                    <span
                      className={`num flex size-6 flex-none items-center justify-center rounded-full text-[11px] font-medium transition-colors ${
                        current ? 'bg-hue text-white' : complete ? 'bg-primary text-white' : reachable ? 'bg-surface text-ink ring-1 ring-control' : 'text-[#9a9a9a] ring-1 ring-line'
                      }`}
                    >
                      {complete ? <Check className="size-3.5" strokeWidth={2.5} /> : index + 1}
                    </span>
                    <span className={current ? 'font-medium text-hue' : reachable ? 'text-ink' : 'text-muted'}>{item.title}</span>
                  </button>
                </li>
              )
            })}
          </ol>
        </nav>

        <div className="min-w-0">
          {/* Phone and tablet progress */}
          <div className="mb-4 xl:hidden">
            <p className="text-[13px]">
              <span className="num text-muted">
                Step {step + 1} of {STEPS.length} ·{' '}
              </span>
              <span className="font-medium">{currentStep.title}</span>
            </p>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-active">
              <motion.div className="h-full rounded-full bg-hue" animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }} transition={SPRING_UI} />
            </div>
          </div>

          <section className="overflow-hidden rounded-card border border-line bg-surface">
            <AnimatePresence mode="wait" custom={direction} initial={false}>
              <motion.div key={currentStep.key} custom={direction} variants={variants} initial="enter" animate="center" exit="exit">
                <header className="border-b border-rule px-5 py-4 sm:px-6">
                  <h2 className="text-base font-semibold leading-6">{currentStep.title}</h2>
                  <p className="mt-0.5 text-[13px] text-muted">{currentStep.description}</p>
                </header>
                <div className="px-5 py-6 sm:px-6">
                  {StepView ? (
                    <StepView divisionLocked={Boolean(revisionId)} form={form} setForm={setForm} errors={errors} />
                  ) : (
                    <div className="flex flex-col gap-4">
                      <p className="text-[13px] text-muted">This is how the approvers will see the application. Use Back, or the steps list, to change anything.</p>
                      <ApplicationSummary form={withoutBlankRows(form)} />
                    </div>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </section>

          <div className="sticky bottom-0 z-20 -mx-4 mt-4 flex items-center justify-between gap-3 border-t border-line bg-ground px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 sm:mx-0 sm:px-0">
            <Button variant="outline" onClick={() => goTo(step - 1)} disabled={step === 0} icon={<ArrowLeft className="size-4" strokeWidth={1.75} />}>
              Back
            </Button>
            <Button variant="outline" onClick={async () => { if (await saveProgress(form)) navigate("/applications") }}>Save draft</Button>
            <span className="hidden items-center gap-1.5 text-xs text-muted sm:flex" aria-live="polite">
              {savedAt ? (
                <>
                  <Check className="size-3.5" strokeWidth={2} />
                  Saved to your account
                </>
              ) : (
                'Progress saves automatically'
              )}
            </span>
            {isLast ? (
              <Button variant="primary" onClick={handleSubmit} icon={<Send className="size-4" strokeWidth={1.75} />}>
                {revisionId ? "Resubmit to Sales" : "Submit application"}
              </Button>
            ) : (
              <Button variant="primary" onClick={() => goTo(step + 1)}>
                Continue
                <ArrowRight className="size-4" strokeWidth={1.75} />
              </Button>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
