/// <reference lib="deno.ns" />

// Supabase Edge Function: submit-budget
// Responsibilities:
// - CORS + origin allowlist
// - Honeypot handling
// - Basic validation
// - Turnstile server-side verification
// - Rate limiting in Postgres (no Upstash)
// - Insert into `budget_submissions`
// - Telegram notification

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1'

type BudgetOption = '1k-3k' | '3k-6k' | '6k-10k' | 'more'

type Payload = {
  name?: unknown
  email?: unknown
  message?: unknown
  budget?: unknown
  turnstileToken?: unknown
  website?: unknown // honeypot
}

type TurnstileVerifyResponse = {
  success: boolean
  hostname?: string
  action?: string
  'error-codes'?: string[]
}

const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_MAX = 5

function json(status: number, body: Record<string, unknown>, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers
    }
  })
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0
}

function isValidEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
}

function isBudget(v: unknown): v is BudgetOption {
  return v === '1k-3k' || v === '3k-6k' || v === '6k-10k' || v === 'more'
}

function parseCsv(v?: string) {
  return (v ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function getOrigin(req: Request) {
  return req.headers.get('origin') ?? undefined
}

function isAllowedOrigin(req: Request) {
  const allowed = parseCsv(Deno.env.get('ALLOWED_ORIGINS'))
  const origin = getOrigin(req)
  if (!allowed.length) return false
  if (!origin) return false
  return allowed.some((o) => origin === o)
}

function corsHeaders(req: Request) {
  const origin = getOrigin(req)
  const allowed = isAllowedOrigin(req)

  // Only reflect origin when explicitly allowed
  const allowOrigin = allowed && origin ? origin : ''

  return {
    ...(allowOrigin ? { 'Access-Control-Allow-Origin': allowOrigin } : {}),
    'Vary': 'Origin',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type, authorization, apikey, x-client-info',
    'Access-Control-Max-Age': '86400'
  }
}

function getIp(req: Request): string {
  const xff = req.headers.get('x-forwarded-for')
  if (xff) return xff.split(',')[0]?.trim() || 'unknown'
  const cf = req.headers.get('cf-connecting-ip')
  if (cf) return cf
  return 'unknown'
}

async function sha256Hex(input: string) {
  const data = new TextEncoder().encode(input)
  const hash = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

async function verifyTurnstile(token: string, ip?: string) {
  const secret = Deno.env.get('TURNSTILE_SECRET_KEY')
  if (!secret) return { ok: false as const, error: 'Missing TURNSTILE_SECRET_KEY.' }

  const form = new URLSearchParams()
  form.set('secret', secret)
  form.set('response', token)
  if (ip && ip !== 'unknown') form.set('remoteip', ip)

  let resp: Response
  try {
    resp = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString()
    })
  } catch {
    return { ok: false as const, error: 'Turnstile network error.' }
  }

  if (!resp.ok) {
    const detail = await resp.text().catch(() => '')
    return { ok: false as const, error: `Turnstile HTTP ${resp.status}: ${detail || 'unknown'}` }
  }

  let data: TurnstileVerifyResponse
  try {
    data = (await resp.json()) as TurnstileVerifyResponse
  } catch {
    return { ok: false as const, error: 'Turnstile invalid JSON response.' }
  }

  return { ok: true as const, data }
}

async function sendTelegram(text: string) {
  const token = Deno.env.get('TELEGRAM_BOT_TOKEN')
  const chatId = Deno.env.get('TELEGRAM_CHAT_ID')
  if (!token || !chatId) return { ok: false as const, error: 'Missing Telegram config.' }

  let resp: Response
  try {
    resp = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        disable_web_page_preview: true
      })
    })
  } catch {
    return { ok: false as const, error: 'Telegram network error.' }
  }

  if (!resp.ok) {
    const detail = await resp.text().catch(() => '')
    return { ok: false as const, error: `Telegram HTTP ${resp.status}: ${detail || 'unknown'}` }
  }

  return { ok: true as const }
}

Deno.serve(async (req) => {
  const cors = corsHeaders(req)

  if (req.method === 'OPTIONS') {
    // Preflight: allow only if origin is allowed
    if (!isAllowedOrigin(req)) return new Response(null, { status: 403, headers: cors })
    return new Response(null, { status: 204, headers: cors })
  }

  if (req.method !== 'POST') {
    return json(405, { error: 'Method not allowed.' }, { ...cors, Allow: 'POST, OPTIONS' })
  }

  if (!isAllowedOrigin(req)) {
    return json(403, { error: 'Forbidden.' }, cors)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceKey) {
    return json(500, { error: 'Server misconfigured.' }, cors)
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { 'X-Client-Info': 'portfolio-submit-budget' } }
  })

  let body: Payload
  try {
    body = (await req.json()) as Payload
  } catch {
    return json(400, { error: 'Invalid JSON.' }, cors)
  }

  // Honeypot: if filled, silently succeed (don’t tell bots they got caught)
  if (isNonEmptyString(body.website)) {
    return json(200, { ok: true }, cors)
  }

  const name = isNonEmptyString(body.name) ? body.name.trim() : ''
  const email = isNonEmptyString(body.email) ? body.email.trim() : ''
  const message = isNonEmptyString(body.message) ? body.message.trim() : ''
  const budget = body.budget
  const token = isNonEmptyString(body.turnstileToken) ? body.turnstileToken.trim() : ''

  if (!name) return json(400, { error: 'Name required.' }, cors)
  if (!email || !isValidEmail(email)) return json(400, { error: 'Valid email required.' }, cors)
  if (!message || message.length > 2000) return json(400, { error: 'Message invalid.' }, cors)
  if (!isBudget(budget)) return json(400, { error: 'Budget required.' }, cors)
  if (!token) return json(401, { error: 'Captcha required.' }, cors)

  const ip = getIp(req)
  const ua = req.headers.get('user-agent') ?? ''
  const ipHash = await sha256Hex(ip)
  const uaHash = await sha256Hex(ua)

  // Rate limit (best effort): count recent submissions by ip_hash
  const since = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString()
  const { count, error: countErr } = await supabase
    .from('budget_submissions')
    .select('id', { count: 'exact', head: true })
    .eq('ip_hash', ipHash)
    .gte('created_at', since)

  if (countErr) {
    // avoid noisy logs with PII; but still return a generic error
    console.error('[submit-budget] rate limit query failed')
  } else if (typeof count === 'number' && count >= RATE_LIMIT_MAX) {
    return json(429, { error: 'Too many requests.' }, cors)
  }

  // Turnstile verify (server-side)
  const captcha = await verifyTurnstile(token, ip)
  if (!captcha.ok) {
    console.error('[submit-budget] turnstile verify error')
    return json(500, { error: 'Captcha verification failed.' }, cors)
  }

  if (!captcha.data.success) {
    // No PII in logs
    console.error('[submit-budget] captcha failed', {
      action: captcha.data.action ?? null,
      hostname: captcha.data.hostname ?? null,
      codes: captcha.data['error-codes'] ?? null
    })
    return json(401, { error: 'Captcha failed.' }, cors)
  }

  if (captcha.data.action && captcha.data.action !== 'contact') {
    console.error('[submit-budget] captcha action mismatch', { action: captcha.data.action })
    return json(401, { error: 'Captcha failed.' }, cors)
  }

  const { error: insertErr } = await supabase.from('budget_submissions').insert({
    name,
    email,
    message,
    budget,
    ip_hash: ipHash,
    ua_hash: uaHash,
    turnstile_action: captcha.data.action ?? null
  })

  if (insertErr) {
    console.error('[submit-budget] insert failed')
    return json(500, { error: 'Server error.' }, cors)
  }

  // Telegram notification (do not leak full message; keep it short)
  const messagePreview = message.replace(/\s+/g, ' ').slice(0, 160)
  const tgText =
    `New budget submission\\n` +
    `Name: ${name}\\n` +
    `Email: ${email}\\n` +
    `Budget: ${budget}\\n` +
    `Message: ${messagePreview}${message.length > messagePreview.length ? '…' : ''}`

  const tg = await sendTelegram(tgText)
  if (!tg.ok) {
    // Don’t fail the form if Telegram is down
    console.error('[submit-budget] telegram notify failed')
  }

  return json(200, { ok: true }, cors)
})

