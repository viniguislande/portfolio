import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import contactImage from '../../../assets/footer_main.webp'
import { type24, type28, type48, type20_mobile, type48_mobile } from '../../styles/typography'
import UnderlineToBackground from '../UnderlineToBackground/UnderlineToBackground'
import { useIsMobile } from '../../hooks/useIsMobile'

type BudgetOption = '1k-3k' | '3k-6k' | '6k-10k' | 'more'

type ContactFormValues = {
  name: string
  email: string
  message: string
  budget: BudgetOption
  turnstileToken: string
  website?: string // honeypot
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string
          action?: string
          callback?: (token: string) => void
          'expired-callback'?: () => void
          'error-callback'?: () => void
          theme?: 'light' | 'dark' | 'auto'
        }
      ) => string
      reset: (widgetId?: string) => void
    }
  }
}

function Contact() {
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
    reset,
    watch
  } = useForm<ContactFormValues>({
    defaultValues: {
      name: '',
      email: '',
      message: '',
      budget: '3k-6k',
      turnstileToken: '',
      website: ''
    },
    mode: 'onBlur'
  })

  const budgetValue = watch('budget')
  const turnstileToken = watch('turnstileToken')

  const [toast, setToast] = useState<{ kind: 'success' | 'error'; message: string } | null>(null)
  const toastTimerRef = useRef<number | null>(null)
  const submitSeqRef = useRef(0)

  const showToast = (kind: 'success' | 'error', message: string) => {
    setToast({ kind, message })
    if (toastTimerRef.current != null) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200)
  }

  useEffect(() => {
    return () => {
      if (toastTimerRef.current != null) window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  // Responsive switch
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window === 'undefined' ? true : window.matchMedia('(min-width: 1024px)').matches
  )

  // Turnstile
  const turnstileDesktopRef = useRef<HTMLDivElement | null>(null)
  const turnstileMobileRef = useRef<HTMLDivElement | null>(null)
  const widgetIdRef = useRef<string | null>(null)

  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

  useEffect(() => {
    if (!siteKey) return
    if (window.turnstile?.render) return

    const existing = document.querySelector('script[data-turnstile="true"]')
    if (existing) return

    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    script.defer = true
    script.dataset.turnstile = 'true'
    document.head.appendChild(script)
  }, [siteKey])

  useEffect(() => {
    if (!siteKey) return
    const mq = window.matchMedia('(min-width: 1024px)')
    const update = () => setIsDesktop(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [siteKey])

  useEffect(() => {
    if (!siteKey) return
    const container = (isDesktop ? turnstileDesktopRef.current : turnstileMobileRef.current) ?? null
    if (!container) return

    let cancelled = false
    const tryRender = () => {
      if (cancelled) return
      if (!window.turnstile?.render) {
        window.setTimeout(tryRender, 50)
        return
      }

      // ensure render on correct container when breakpoint changes
      if (widgetIdRef.current) {
        try {
          window.turnstile.reset(widgetIdRef.current)
        } catch {
          // ignore
        }
        widgetIdRef.current = null
      }

      widgetIdRef.current = window.turnstile.render(container, {
        sitekey: siteKey,
        action: 'contact',
        callback: (token) => setValue('turnstileToken', token, { shouldValidate: true }),
        'expired-callback': () => setValue('turnstileToken', '', { shouldValidate: true }),
        'error-callback': () => setValue('turnstileToken', '', { shouldValidate: true }),
        theme: 'light'
      })
    }

    tryRender()
    return () => {
      cancelled = true
    }
  }, [siteKey, setValue, isDesktop])

  const budgetOptions = useMemo(
    () =>
      [
        { value: '1k-3k', label: '1K - 3K' },
        { value: '3k-6k', label: '3K - 6K' },
        { value: '6k-10k', label: '6K - 10K' },
        { value: 'more', label: 'More' }
      ] as const,
    []
  )

  // Auto-grow textarea (start 1 line, grows when typing)
  const messageDesktopRef = useRef<HTMLTextAreaElement | null>(null)
  const messageMobileRef = useRef<HTMLTextAreaElement | null>(null)

  const autosize = (el: HTMLTextAreaElement | null) => {
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }

  const canSubmit = !isSubmitting && !!turnstileToken
  const isMobile = useIsMobile()
  const bodyStyle = isMobile ? type20_mobile : type24
  const headingStyle = isMobile ? type48_mobile : type48

  const submitTextStyle = {
    ...bodyStyle,
    textDecoration: 'none',
    whiteSpace: 'nowrap',
    cursor: canSubmit ? 'pointer' : 'default'
  } as const

  // Budget selected styling (must be black bg + green text)
  const budgetPillBaseStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    border: 'none',
    borderRadius: 0,
    padding: '0 0.25rem',
    userSelect: 'none'
  }

  const budgetInputHiddenStyle: React.CSSProperties = {
    position: 'absolute',
    opacity: 0,
    pointerEvents: 'none',
    width: 1,
    height: 1
  }

  const budgetPillStyle = (checked: boolean): React.CSSProperties => ({
    ...budgetPillBaseStyle,
    background: checked ? '#000000' : 'transparent',
    color: checked ? '#00803A' : '#000000'
  })

  // ✅ FIX: register textarea properly (so RHF captures message)
  const messageRegisterDesktop = register('message', { required: 'Please tell me what you need help with.' })
  const messageRegisterMobile = register('message', { required: 'Please tell me what you need help with.' })

  const onSubmit = handleSubmit(async (values) => {
    const currentSeq = ++submitSeqRef.current

    try {
      if (!supabaseUrl || !supabaseAnonKey) {
        showToast('error', 'Contact form is not configured.')
        return
      }

      const endpoint = `${supabaseUrl.replace(/\/$/, '')}/functions/v1/submit-budget`

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${supabaseAnonKey}`,
        apikey: supabaseAnonKey
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          message: values.message,
          budget: values.budget,
          turnstileToken: values.turnstileToken,
          website: values.website
        })
      })

      if (currentSeq !== submitSeqRef.current) return

      if (res.ok) {
        showToast('success', 'Message sent.')
        reset({
          name: '',
          email: '',
          message: '',
          budget: '3k-6k',
          turnstileToken: '',
          website: ''
        })

        // reset textarea heights
        if (messageDesktopRef.current) messageDesktopRef.current.style.height = 'auto'
        if (messageMobileRef.current) messageMobileRef.current.style.height = 'auto'

        if (widgetIdRef.current && window.turnstile?.reset) {
          window.turnstile.reset(widgetIdRef.current)
        }
        return
      }

      if (res.status === 429) {
        showToast('error', 'Too many attempts. Try again in a minute.')
        return
      }

      const payload = (await res.json().catch(() => null)) as { error?: string } | null
      showToast('error', payload?.error || 'Something went wrong. Try again.')
    } catch {
      if (currentSeq !== submitSeqRef.current) return
      showToast('error', 'Network error. Try again.')
    }
  })

  return (
    <section className="relative contact">
      {/* Desktop (>=lg) */}
      {isDesktop && (
        <div className="grid-12">
          <div style={{ gridColumn: '1 / 13' }}>
            <p style={bodyStyle}>Let&apos;s talk</p>
          </div>

          <div style={{ gridColumn: '1 / 13', marginTop: '1rem' }}>
            <div style={{ height: '1px', width: '100%', background: '#000000' }} />
          </div>

          <div style={{ gridColumn: '1 / 7', marginTop: '1rem' }}>
            <p style={{ ...headingStyle, margin: 0 }}>
              This form is the starting point for new projects and conversations. If you&apos;re looking for a
              considered approach to design, we can begin by talking through context, ideas and expectations.
            </p>
          </div>

          <div style={{ gridColumn: '7 / 13', marginTop: '1rem' }}>
            <form onSubmit={onSubmit} noValidate>
              <input type="hidden" {...register('turnstileToken', { required: 'Please complete the captcha.' })} />

              {/* honeypot */}
              <input
                tabIndex={-1}
                autoComplete="off"
                style={{ position: 'absolute', left: '-9999px', width: 1, height: 1 }}
                aria-hidden="true"
                {...register('website')}
              />

              <div className="contact-field" style={{ marginTop: '0.5rem' }}>
                <input
                  id="contact-name"
                  className="contact-input"
                  type="text"
                  autoComplete="name"
                  placeholder="Name"
                  aria-label="Name"
                  style={bodyStyle}
                  aria-invalid={errors.name ? 'true' : 'false'}
                  aria-describedby={errors.name ? 'contact-name-err' : undefined}
                  {...register('name', { required: 'Please enter your name.' })}
                />
                {errors.name?.message && (
                  <p className="contact-error" id="contact-name-err">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div className="contact-field" style={{ marginTop: '1.75rem' }}>
                <input
                  id="contact-email"
                  className="contact-input"
                  type="email"
                  autoComplete="email"
                  placeholder="Email"
                  aria-label="Email"
                  style={bodyStyle}
                  aria-invalid={errors.email ? 'true' : 'false'}
                  aria-describedby={errors.email ? 'contact-email-err' : undefined}
                  {...register('email', {
                    required: 'Please enter your email.',
                    pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Please enter a valid email.' }
                  })}
                />
                {errors.email?.message && (
                  <p className="contact-error" id="contact-email-err">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div className="contact-field" style={{ marginTop: '1.75rem' }}>
                <textarea
                  id="contact-message"
                  className="contact-input"
                  rows={1}
                  placeholder="How can I help you?"
                  aria-label="How can I help you?"
                  aria-invalid={errors.message ? 'true' : 'false'}
                  aria-describedby={errors.message ? 'contact-message-err' : undefined}
                  style={{ ...bodyStyle, resize: 'none', overflow: 'hidden' }}
                  {...messageRegisterDesktop}
                  ref={(el) => {
                    messageDesktopRef.current = el
                    messageRegisterDesktop.ref(el)
                  }}
                  onInput={(e) => autosize(e.currentTarget)}
                />
                {errors.message?.message && (
                  <p className="contact-error" id="contact-message-err">
                    {errors.message.message}
                  </p>
                )}
              </div>

              <fieldset style={{ border: 0, padding: 0, margin: '1.75rem 0 0' }}>
                <legend style={{ ...bodyStyle, opacity: 0.6 }}>Budget</legend>

                <div className="contact-budget" style={{ marginTop: '0.75rem', width: '100%' }}>
                  {budgetOptions.map((opt) => {
                    const id = `contact-budget-${opt.value}`
                    const checked = budgetValue === opt.value
                    return (
                      <label
                        key={opt.value}
                        htmlFor={id}
                        className="contact-budget-pill"
                        data-checked={checked ? 'true' : 'false'}
                        style={budgetPillStyle(checked)}
                      >
                        <input
                          id={id}
                          type="radio"
                          value={opt.value}
                          style={budgetInputHiddenStyle}
                          {...register('budget', { required: 'Please choose a budget.' })}
                        />
                        <span style={bodyStyle}>{opt.label}</span>
                      </label>
                    )
                  })}
                </div>
                {errors.budget?.message && <p className="contact-error">{errors.budget.message}</p>}
              </fieldset>

              <div style={{ marginTop: '1.25rem' }}>
                <div ref={turnstileDesktopRef} />
                {errors.turnstileToken?.message && <p className="contact-error">{errors.turnstileToken.message}</p>}
              </div>

              <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'center' }}>
                <UnderlineToBackground as="button" type="submit" disabled={!canSubmit} className="contact-submit">
                  <span style={submitTextStyle}>{isSubmitting ? 'Sending…' : 'Submit'}</span>
                </UnderlineToBackground>
              </div>

              <div style={{ marginTop: '3rem', maxWidth: '26.5rem' }}>
                <img src={contactImage} alt="" style={{ width: '100%', height: 'auto', display: 'block', objectFit: 'cover' }} />
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mobile (<lg): mesmo grid-12, margem 1rem */}
      {!isDesktop && (
        <div className="grid-12">
          <div style={{ gridColumn: '1 / 7' }}>
            <p style={bodyStyle}>Let&apos;s talk</p>
          </div>
          <div style={{ gridColumn: '1 / 7', marginTop: '1rem', height: '1px', width: '100%', background: '#000000' }} />
          <div style={{ gridColumn: '1 / 7', marginTop: '1rem' }}>
            <p style={{ ...type28, margin: 0 }}>
              This form is the starting point for new projects and conversations. If you&apos;re looking for a
              considered approach to design, we can begin by talking through context, ideas and expectations.
            </p>
          </div>

          <form onSubmit={onSubmit} noValidate style={{ gridColumn: '1 / 7', marginTop: '3rem' }}>
            <input type="hidden" {...register('turnstileToken', { required: 'Please complete the captcha.' })} />

            <input
              tabIndex={-1}
              autoComplete="off"
              style={{ position: 'absolute', left: '-9999px', width: 1, height: 1 }}
              aria-hidden="true"
              {...register('website')}
            />

            <div className="contact-field">
              <input
                id="contact-name-m"
                className="contact-input"
                type="text"
                autoComplete="name"
                placeholder="Name"
                aria-label="Name"
                style={bodyStyle}
                aria-invalid={errors.name ? 'true' : 'false'}
                aria-describedby={errors.name ? 'contact-name-m-err' : undefined}
                {...register('name', { required: 'Please enter your name.' })}
              />
              {errors.name?.message && (
                <p className="contact-error" id="contact-name-m-err">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div className="contact-field" style={{ marginTop: '2rem' }}>
              <input
                id="contact-email-m"
                className="contact-input"
                type="email"
                autoComplete="email"
                placeholder="Email"
                aria-label="Email"
                style={bodyStyle}
                aria-invalid={errors.email ? 'true' : 'false'}
                aria-describedby={errors.email ? 'contact-email-m-err' : undefined}
                {...register('email', {
                  required: 'Please enter your email.',
                  pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Please enter a valid email.' }
                })}
              />
              {errors.email?.message && (
                <p className="contact-error" id="contact-email-m-err">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="contact-field" style={{ marginTop: '2rem' }}>
              <textarea
                id="contact-message-m"
                className="contact-input"
                rows={1}
                placeholder="How can I help you?"
                aria-label="How can I help you?"
                aria-invalid={errors.message ? 'true' : 'false'}
                aria-describedby={errors.message ? 'contact-message-m-err' : undefined}
                style={{ ...bodyStyle, resize: 'none', overflow: 'hidden' }}
                {...messageRegisterMobile}
                ref={(el) => {
                  messageMobileRef.current = el
                  messageRegisterMobile.ref(el)
                }}
                onInput={(e) => autosize(e.currentTarget)}
              />
              {errors.message?.message && (
                <p className="contact-error" id="contact-message-m-err">
                  {errors.message.message}
                </p>
              )}
            </div>

            <fieldset style={{ border: 0, padding: 0, margin: '2rem 0 0' }}>
              <legend style={{ ...bodyStyle, opacity: 0.6 }}>Budget</legend>

              <div
                className="contact-budget"
                style={{ marginTop: '1rem', width: '100%' }}
              >
                {budgetOptions.map((opt) => {
                  const id = `contact-budget-m-${opt.value}`
                  const checked = budgetValue === opt.value
                  return (
                    <label
                      key={opt.value}
                      htmlFor={id}
                      className="contact-budget-pill"
                      data-checked={checked ? 'true' : 'false'}
                      style={{ ...budgetPillStyle(checked), flex: '0 0 auto' }}
                    >
                      <input
                        id={id}
                        type="radio"
                        value={opt.value}
                        style={budgetInputHiddenStyle}
                        {...register('budget', { required: 'Please choose a budget.' })}
                      />
                      <span style={bodyStyle}>{opt.label}</span>
                    </label>
                  )
                })}
              </div>

              {errors.budget?.message && <p className="contact-error">{errors.budget.message}</p>}
            </fieldset>

            <div style={{ marginTop: '2.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div ref={turnstileMobileRef} />
              {errors.turnstileToken?.message && <p className="contact-error">{errors.turnstileToken.message}</p>}
            </div>

            <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'center' }}>
              <UnderlineToBackground as="button" type="submit" disabled={!canSubmit} className="contact-submit">
                <span style={submitTextStyle}>{isSubmitting ? 'Sending…' : 'Submit'}</span>
              </UnderlineToBackground>
            </div>
          </form>

          <div style={{ gridColumn: '4 / 7', marginTop: '3.75rem', marginBottom: '11.25rem' }}>
            <img src={contactImage} alt="" style={{ width: '100%', height: 'auto', display: 'block', objectFit: 'cover' }} />
          </div>
        </div>
      )}

      {toast && (
        <div className="contact-toast" role="status" aria-live="polite">
          <span style={{ ...bodyStyle, color: toast.kind === 'error' ? '#FFFFFF' : '#00803A' }}>{toast.message}</span>
        </div>
      )}
    </section>
  )
}

export default Contact
