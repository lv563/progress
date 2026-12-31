/** Finds the payment described by an email. Deliberately strict: when in doubt it returns null. */
export type Currency = 'DOP' | 'USD' | 'COP' | 'MXN' | 'EUR'
export const CURRENCIES: Currency[] = ['DOP', 'USD', 'COP', 'MXN', 'EUR']

export interface MailMessage { id: string; from: string; subject: string; date: string; text: string }   // date: yyyy-MM-dd
export interface ParsedExpense { amount: number; currency: Currency; date: string; merchant: string; category: string }

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// It did not go through, it is not a charge, or the money came in
const REJECT = [
  /\b(rechazad|declinad|denegad|cancelad|anulad|fallid|declined|failed|cancell?ed|unsuccessful)[a-z]*/,
  /\b(no (se )?(pudo|pudimos|fue posible)|could not be|couldn'?t|was not) (\w+ )?(procesar|completar|realizar|process|charged|completed?)/,
  /\b(reembolso|devolucion|reverso|refund(ed)?)\b/,
  /\b(recibiste|has recibido|te (envio|transfirio|deposito)|deposito recibido|transferencia recibida|abono a tu cuenta|you received|payment received from)\b/,
  /\b(codigo de (verificacion|seguridad|acceso)|verification code|one-time|otp)\b/,
]
// Weaker signs, judged on the subject only: a real receipt may mention them at the bottom
const REJECT_SUBJECT = [
  /\b(oferta|descuento|promocion|cupon|newsletter|sale|% off|off your|ahorra|gana)\b/, /\d+ ?%/,
  /\b(estado de cuenta|corte de tarjeta|account statement|resumen mensual)\b/,
  /\b(vence|proxim[oa] (pago|factura|a vencer)|por vencer|pendiente de pago|recordatorio|payment due|upcoming|reminder|carrito|cotizacion|quote)\b/,
]
const EVIDENCE = /\b(compra (realizada|aprobada|exitosa|con tu|por|en)|realizaste (una|un) (compra|pago|consumo|transferencia|retiro)|consumo (realizado|aprobado|con|por|en)|notificacion de (consumo|compra|transaccion)|pago (realizado|exitoso|aprobado|recibido|confirmado|procesado)|tu (pago|compra|pedido|recibo)|transferencia (realizada|enviada|exitosa)|transaccion (aprobada|exitosa|realizada)|retiro (de|en)|recibo|comprobante|factura pagada|gracias por tu (compra|pago|pedido)|receipt|order confirm(ed|ation)|payment (confirmation|successful|received)|your (order|payment|purchase)|you paid|amount paid|thank(s| you) for your (order|purchase|payment)|(was|has been) charged)\b/

const CATEGORY: [string, RegExp][] = [
  ['Alimentación', /\b(supermercado|market|colmado|restaurant|pizza|burger|pollo|cafe|coffee|starbucks|mcdonald|kfc|uber ?eats|pedidosya|rappi|food|comida|bravo|sirena|jumbo)/],
  ['Transporte', /\b(uber|indrive|didi|lyft|cabify|gasolina|combustible|texaco|shell|esso|peaje|parqueo|parking|taxi|total ?energies)/],
  ['Vivienda', /\b(alquiler|renta|edesur|edenorte|edeeste|energia|electricidad|agua potable|internet|claro|altice|condominio|gas)\b/],
  ['Entretenimiento', /\b(netflix|spotify|disney|hbo|youtube|prime video|cine|cinema|steam|playstation|xbox|nintendo|twitch)/],
  ['Educación', /\b(universidad|curso|udemy|coursera|platzi|colegio|libreria|amazon kindle|duolingo|academy)/],
  ['Salud', /\b(farmacia|pharmacy|clinica|hospital|medic[oa]|laboratorio|dental|seguro|gym|gimnasio)/],
  ['Compras', /\b(amazon|ebay|shein|temu|aliexpress|mercado ?libre|walmart|zara|nike|adidas|ikea|apple|tienda|store|plaza)/],
]
export const categoryFor = (text: string) => CATEGORY.find(([, re]) => re.test(plain(text)))?.[0] ?? 'Otros'

const SIGN = String.raw`(?:RD\s?\$|US\s?\$|U\$S|MX\s?\$|COL?\s?\$|\$|€|DOP|USD|COP|MXN|EUR)`
const NUMBER = String.raw`\d{1,3}(?:[.,\s]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?`
const MONEY = new RegExp(String.raw`(${SIGN})\s?(${NUMBER})(?!\d)(?:\s?(DOP|USD|COP|MXN|EUR)\b)?|(?<![\d.,])(${NUMBER})\s?(DOP|USD|COP|MXN|EUR)\b`, 'gi')

export function parseAmount(raw: string): number {
  const s = raw.replace(/\s/g, '')
  const last = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','))
  const decimals = last >= 0 ? s.length - last - 1 : 0
  // Only one or two digits after the last mark are cents; three are thousands
  return decimals === 1 || decimals === 2
    ? Number(`${s.slice(0, last).replace(/[.,]/g, '')}.${s.slice(last + 1)}`)
    : Number(s.replace(/[.,]/g, ''))
}

function currencyOf(sign: string | undefined, code: string | undefined, local: Currency): Currency {
  const c = (code ?? sign ?? '').toUpperCase().replace(/\s/g, '')
  if (c === 'RD$' || c === 'DOP') return 'DOP'
  if (c === 'US$' || c === 'U$S' || c === 'USD') return 'USD'
  if (c === 'MX$' || c === 'MXN') return 'MXN'
  if (c === 'COP' || c === 'CO$' || c === 'COL$') return 'COP'
  if (c === '€' || c === 'EUR') return 'EUR'
  return local
}

const TOTAL = /(total( pagado| a pagar| del pedido| cobrado)?|monto|importe|valor|amount( paid| charged)?|grand total|you paid|pagaste|por)\s*(de la (compra|transaccion|operacion))?\s*:?\s*(de|por)?\s*$/
const NOT_TOTAL = /(sub\s?-?total|disponible|balance|saldo|limite|ahorraste|descuento|itbis|impuesto|tax|propina|envio|shipping|puntos|minimo|available)[^\n\d]{0,25}$/

function findAmount(text: string, local: Currency) {
  const flat = plain(text)
  const found = [...text.matchAll(MONEY)].map(m => {
    const before = flat.slice(Math.max(0, m.index - 45), m.index)
    return { amount: parseAmount(m[2] ?? m[4]), currency: currencyOf(m[1], m[3] ?? m[5], local), total: TOTAL.test(before) && !/sub\s?-?total\s*:?\s*$/.test(before), skip: NOT_TOTAL.test(before) }
  }).filter(x => x.amount > 0 && x.amount < 100_000_000 && !x.skip)
  const totals = found.filter(x => x.total)
  // A single distinct amount needs no label. Several unlabelled ones are ambiguous.
  if (totals.length) return totals.reduce((a, b) => b.amount > a.amount ? b : a)
  return new Set(found.map(x => `${x.amount}${x.currency}`)).size === 1 ? found[0] : null
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const EN_MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

/** Date written next to "Fecha", when it is close to the day the email arrived. */
function findDate(text: string, received: string): string {
  const near = /(?:fecha|date)[^\d\n]{0,30}(.{0,40})/i.exec(plain(text))?.[1] ?? ''
  let y = 0, m = 0, d = 0
  const iso = /(\d{4})-(\d{2})-(\d{2})/.exec(near), dmy = /(\d{1,2})[/-](\d{1,2})[/-](\d{4})/.exec(near), word = /(\d{1,2})(?: de |[ -])([a-z]{3})[a-z]*\.?(?: de |[ ,-]+)(\d{4})/.exec(near)
  if (iso) [y, m, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])]
  else if (dmy) {
    [d, m, y] = [Number(dmy[1]), Number(dmy[2]), Number(dmy[3])]
    if (m > 12) [d, m] = [m, d]
  } else if (word) {
    [d, y] = [Number(word[1]), Number(word[3])]
    m = Math.max(MONTHS.indexOf(word[2]), EN_MONTHS.indexOf(word[2])) + 1
  }
  if (!y || m < 1 || m > 12 || d < 1 || d > 31) return received
  const day = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  const apart = (Date.parse(received) - Date.parse(day)) / 86400000
  return apart >= 0 && apart <= 10 ? day : received
}

const tidy = (s: string) => s.replace(/\s+/g, ' ').replace(/[\s.,;:*-]+$/, '').trim().slice(0, 60)

function findMerchant(mail: MailMessage): string {
  const labelled = /(?:comercio|establecimiento|beneficiario|merchant|localidad|pagado a|paid to)\s*:?\s*\n?\s*([^\n]{2,60})/i.exec(mail.text)?.[1]
  if (labelled) return tidy(labelled)
  const inText = /(?:[Cc]ompra|[Cc]onsumo|[Pp]ago|[Pp]urchase)[^\n]{0,60}?\s(?:en|at)\s+([A-ZÁÉÍÓÚÑ0-9][^\n,.]{1,40}?)(?=\s+(?:por|el|con|for|on)\s|[,.\n]|$)/.exec(mail.text)?.[1]
  if (inText && !/^(tu|su|l[ao]s?|el)\b/i.test(inText)) return tidy(inText)
  const name = tidy(mail.from.replace(/<[^>]*>/, '').replace(/"/g, ''))
  const domain = /@(?:[\w-]+\.)*([\w-]+)\.\w+/.exec(mail.from)?.[1]
  return name && !name.includes('@') ? name : domain ? domain[0].toUpperCase() + domain.slice(1) : tidy(mail.subject) || 'Sin comercio'
}

export function parseExpense(mail: MailMessage, local: Currency): ParsedExpense | null {
  const subject = plain(mail.subject), body = plain(mail.text), all = `${subject}\n${body}`
  if (REJECT_SUBJECT.some(re => re.test(subject))) return null
  if (REJECT.some(re => re.test(subject) || re.test(body.slice(0, 1500)))) return null
  if (!EVIDENCE.test(all.slice(0, 4000))) return null
  const money = findAmount(`${mail.subject}\n${mail.text}`, local)
  if (!money) return null
  const merchant = findMerchant(mail)
  return { amount: money.amount, currency: money.currency, date: findDate(mail.text, mail.date), merchant, category: categoryFor(`${merchant} ${mail.subject}`) }
}

const daysApart = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / 86400000

/** Same amount within two days: the bank and the shop often write about the same purchase. */
export const sameExpense = (a: { amount: number; date: string }, b: { amount: number; date: string }) =>
  Math.abs(a.amount - b.amount) < 0.01 && daysApart(a.date.slice(0, 10), b.date.slice(0, 10)) <= 2

/** Spending of a period by category, highest first. */
export function spendingBy(transactions: { type: string; date: string; amount: number; category: string }[], from: string, to: string) {
  const rows = transactions.filter(t => t.type === 'expense' && t.date.slice(0, 10) >= from && t.date.slice(0, 10) <= to)
  const by = new Map<string, number>()
  rows.forEach(t => by.set(t.category, (by.get(t.category) ?? 0) + t.amount))
  return { total: rows.reduce((a, t) => a + t.amount, 0), count: rows.length, categories: [...by].sort((a, b) => b[1] - a[1]) }
}
