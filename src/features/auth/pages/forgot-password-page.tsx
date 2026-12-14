import { useState, type FormEvent } from 'react'
import { Link } from '@tanstack/react-router'

import { getApiErrorMessage } from '../../../shared/api/errors'
import { Button } from '../../../shared/components/ui/button'
import { buttonVariants } from '../../../shared/components/ui/button-variants'
import { Input } from '../../../shared/components/ui/input'
import { Label } from '../../../shared/components/ui/label'
import { requestPasswordReset } from '../api/auth-api'
import { PublicAuthShell } from '../components/public-auth-shell'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-xs text-rose-500">{message}</p>
}

const COPY = {
  reset: {
    title: 'Forgot password?',
    description:
      'Enter the email on your Yanks & Brits account. We will send a reset link if it matches an active login.',
    sent: 'If an account exists for this address, we sent a link to reset your password. It works for 1 hour.',
    button: 'Send reset link',
    footer: 'Remembered it?',
  },
  create: {
    title: 'Create your password',
    description:
      'First time signing in? Enter the email Yanks & Brits has on file for you. We will email a link to confirm it and create your password.',
    sent: 'If this email is registered with us, we sent a link to create your password. It works for 1 hour.',
    button: 'Send link',
    footer: 'Already have a password?',
  },
}

/** First-time sign-in: same emailed link as a reset, worded for someone with no password yet. */
export function CreatePasswordPage() {
  return <PasswordLinkPage mode="create" />
}

export default function ForgotPasswordPage() {
  return <PasswordLinkPage mode="reset" />
}

function PasswordLinkPage({ mode }: { mode: keyof typeof COPY }) {
  const copy = COPY[mode]
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string>()
  const [submitError, setSubmitError] = useState<string>()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = email.trim()
    if (!trimmed || !trimmed.includes('@')) {
      setEmailError('Enter a valid email address.')
      return
    }

    setIsSubmitting(true)
    setEmailError(undefined)
    setSubmitError(undefined)

    try {
      await requestPasswordReset(trimmed)
      setSent(true)
    } catch (error) {
      setSubmitError(
        getApiErrorMessage(error, 'Unable to send the link. Please try again.'),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  if (sent) {
    return (
      <PublicAuthShell
        title="Check your email"
        description={copy.sent}
      >
        <p className="mb-6 rounded-xl bg-[#EDF4FF] px-4 py-3 text-sm font-medium text-[#2F5A94]">
          {email.trim()}
        </p>
        <Link to="/login" className={buttonVariants({ size: 'lg', fullWidth: true })}>
          Back to sign in
        </Link>
      </PublicAuthShell>
    )
  }

  return (
    <PublicAuthShell
      title={copy.title}
      description={copy.description}
    >
      <form className="space-y-5" onSubmit={handleSubmit} noValidate>
        <div className="space-y-2.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              setEmailError(undefined)
            }}
          />
          <FieldError message={emailError} />
        </div>
        {submitError ? <FieldError message={submitError} /> : null}
        <Button type="submit" size="lg" fullWidth disabled={isSubmitting}>
          {isSubmitting ? 'Sending...' : copy.button}
        </Button>
        <p className="text-center text-sm text-slate-500">
          {copy.footer}{' '}
          <Link
            to="/login"
            className="font-medium text-[#4274B9] hover:text-[#2F5A94]"
          >
            Sign in
          </Link>
        </p>
      </form>
    </PublicAuthShell>
  )
}
