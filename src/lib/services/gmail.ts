/**
 * Reads Gmail straight from the browser with Google's own sign-in and read-only permission.
 * The access token lives in memory for this visit only: it is never saved nor sent to our server.
 */
import { localDate } from '@/lib/utils/localDate'
import type { MailMessage } from '@/lib/utils/mailExpense'

const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly'
const API = 'https://gmail.googleapis.com/gmail/v1/users/me/messages'
const MAX_MESSAGES = 200

export const gmailClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? ''

interface TokenResponse { access_token?: string; expires_in?: string | number; error?: string }
interface GoogleAccounts { accounts: { oauth2: {
  initTokenClient: (c: { client_id: string; scope: string; prompt?: string; callback: (r: TokenResponse) => void; error_callback: (e: { type: string }) => void }) => { requestAccessToken: () => void }
  hasGrantedAllScopes: (r: TokenResponse, scope: string) => boolean
  revoke: (token: string, done: () => void) => void
} } }
declare global { interface Window { google?: GoogleAccounts } }

let token: { value: string; until: number } | null = null
let script: Promise<void> | null = null

/** Load ahead of the click, or the browser may block the sign-in window. */
export function loadGoogle(): Promise<void> {
  script ??= new Promise<void>((resolve, reject) => {
    if (window.google?.accounts) return resolve()
    const el = document.createElement('script')
    el.src = 'https://accounts.google.com/gsi/client'
    el.async = true
    el.onload = () => resolve()
    el.onerror = () => { script = null; el.remove(); reject(new Error('No se pudo abrir Google. Revisa tu conexión o el bloqueador de anuncios.')) }
    document.head.append(el)
  })
  return script
}

async function getToken(): Promise<string> {
  if (token && token.until > Date.now()) return token.value
  await loadGoogle()
  const oauth = window.google!.accounts.oauth2
  return new Promise((resolve, reject) => {
    oauth.initTokenClient({
      client_id: gmailClientId, scope: SCOPE, prompt: '',
      callback: r => {
        if (!r.access_token || !oauth.hasGrantedAllScopes(r, SCOPE)) return reject(new Error('Falta el permiso para leer tu correo. Vuelve a intentarlo y márcalo en la ventana de Google.'))
        token = { value: r.access_token, until: Date.now() + (Number(r.expires_in ?? 3600) - 60) * 1000 }
        resolve(token.value)
      },
      error_callback: e => reject(new Error(e.type === 'popup_failed_to_open' ? 'Tu navegador bloqueó la ventana de Google. Permítela e inténtalo otra vez.' : 'Se cerró la ventana de Google antes de terminar.')),
    }).requestAccessToken()
  })
}

export function disconnectGmail(): Promise<void> {
  const value = token?.value
  token = null
  return new Promise(resolve => value && window.google ? window.google.accounts.oauth2.revoke(value, resolve) : resolve())
}

async function get<T>(url: string, bearer: string): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${bearer}` } })
    if (res.ok) return res.json()
    if ((res.status === 429 || res.status >= 500) && attempt < 3) { await new Promise(r => setTimeout(r, 1000 * 2 ** attempt)); continue }
    if (res.status === 401) { token = null; throw new Error('Tu permiso de Google venció. Busca otra vez para renovarlo.') }
    if (res.status === 403) throw new Error('Google no dio acceso. Revisa que la API de Gmail esté activada en tu proyecto de Google Cloud.')
    throw new Error('Gmail no respondió. Inténtalo en unos minutos.')
  }
}

interface Part { mimeType?: string; body?: { data?: string }; parts?: Part[]; headers?: { name: string; value: string }[] }

const decode = (data: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(data.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))

export function htmlToText(html: string): string {
  const doc = new DOMParser().parseFromString(html.replace(/<(br|\/p|\/div|\/tr|\/li|\/h\d)\b[^>]*>/gi, '$&\n').replace(/<\/td>/gi, '$& '), 'text/html')
  doc.querySelectorAll('style,script,head').forEach(e => e.remove())
  return (doc.body.textContent ?? '').replace(/[^\S\n]+/g, ' ').replace(/ ?\n\s*/g, '\n').trim()
}

function bodyOf(part: Part): string {
  const all: Part[] = []
  const walk = (p: Part) => { all.push(p); p.parts?.forEach(walk) }
  walk(part)
  const read = (type: string) => all.filter(p => p.mimeType === type && p.body?.data).map(p => decode(p.body!.data!)).join('\n').trim()
  const text = read('text/plain')
  // Some senders put a "view in your browser" line as the plain version
  return text.length > 80 ? text : htmlToText(read('text/html')) || text
}

const QUERY = '(compra OR consumo OR pago OR transferencia OR factura OR recibo OR comprobante OR receipt OR "your order" OR payment OR invoice OR purchase) -in:chats -in:sent -in:drafts -category:promotions -category:social'

export async function fetchPaymentMails(days: number, known: Set<string>, onProgress: (done: number, total: number) => void): Promise<{ mails: MailMessage[]; truncated: boolean }> {
  const bearer = await getToken()
  const ids: string[] = []
  let page = ''
  do {
    const q = new URLSearchParams({ q: `${QUERY} newer_than:${days}d`, maxResults: '100', ...(page && { pageToken: page }) })
    const r = await get<{ messages?: { id: string }[]; nextPageToken?: string }>(`${API}?${q}`, bearer)
    ids.push(...(r.messages ?? []).map(m => m.id).filter(id => !known.has(id)))
    page = r.nextPageToken ?? ''
  } while (page && ids.length <= MAX_MESSAGES)

  const wanted = ids.slice(0, MAX_MESSAGES)
  const mails: MailMessage[] = []
  for (let i = 0; i < wanted.length; i += 10) {
    mails.push(...await Promise.all(wanted.slice(i, i + 10).map(async id => {
      const m = await get<{ id: string; internalDate: string; payload: Part }>(`${API}/${id}?format=full`, bearer)
      const header = (n: string) => m.payload.headers?.find(h => h.name.toLowerCase() === n)?.value ?? ''
      return { id: m.id, from: header('from'), subject: header('subject'), date: localDate(new Date(Number(m.internalDate))), text: bodyOf(m.payload) }
    })))
    onProgress(mails.length, wanted.length)
  }
  return { mails, truncated: ids.length > MAX_MESSAGES || !!page }
}
