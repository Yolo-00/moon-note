import { isInt, isObject, isText } from './validate'

/** 用密码锁好的数据密钥，见 docs/05-privacy.md。随备份文件明文保存 */
export interface KeyBox {
  iterations: number
  salt: string
  iv: string
  wrapped: string
}

export interface Sealed {
  iv: string
  data: string
}

export const ITERATIONS = 600_000
const MAX_ITERATIONS = 5_000_000
const SALT_BYTES = 16
const IV_BYTES = 12
const KEY_BYTES = 32
const CHUNK = 0x8000
/** 50 MB 的文件转成 base64 后的上限 */
const MAX_DATA = 70_000_000

export const MIN_PASSWORD = 8

export class WrongPassword extends Error {}

/** 密码不合要求时返回要显示的提示 */
export function passwordProblem(password: string): string | null {
  // 按字数算，一个表情也只算一位
  const length = Array.from(password).length
  if (length < MIN_PASSWORD) {
    return `至少要 ${MIN_PASSWORD} 位，还差 ${MIN_PASSWORD - length} 位。`
  }
  return /^\p{Nd}+$/u.test(password) ? '不能全是数字，加几个字母或文字。' : null
}

export function toBase64(bytes: Uint8Array): string {
  let text = ''
  for (let i = 0; i < bytes.length; i += CHUNK) {
    text += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
  }
  return btoa(text)
}

export const fromBase64 = (text: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(atob(text), (c) => c.charCodeAt(0))

const random = (length: number) => crypto.getRandomValues(new Uint8Array(length))

async function passwordKey(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  // 同一个字在不同系统里可能有两种编码，统一后换设备才打得开
  const bytes = new TextEncoder().encode(password.normalize('NFKC'))
  const base = await crypto.subtle.importKey('raw', bytes, 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

const dataKey = (raw: BufferSource) =>
  crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt'])

/** 生成一把新的数据密钥，并用密码锁好 */
export async function createKey(password: string): Promise<{ key: CryptoKey; box: KeyBox }> {
  const raw = random(KEY_BYTES)
  const salt = random(SALT_BYTES)
  const iv = random(IV_BYTES)
  const outer = await passwordKey(password, salt, ITERATIONS)
  const wrapped = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, outer, raw)
  const key = await dataKey(raw)
  raw.fill(0)
  return {
    key,
    box: {
      iterations: ITERATIONS,
      salt: toBase64(salt),
      iv: toBase64(iv),
      wrapped: toBase64(new Uint8Array(wrapped)),
    },
  }
}

/** 用密码打开；密码不对时抛出 WrongPassword */
export async function openKey(password: string, box: KeyBox): Promise<CryptoKey> {
  const outer = await passwordKey(password, fromBase64(box.salt), box.iterations)
  let raw: ArrayBuffer
  try {
    raw = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromBase64(box.iv) },
      outer,
      fromBase64(box.wrapped),
    )
  } catch {
    throw new WrongPassword()
  }
  return dataKey(raw)
}

export async function seal(key: CryptoKey, content: unknown): Promise<Sealed> {
  const iv = random(IV_BYTES)
  const plain = new TextEncoder().encode(JSON.stringify(content))
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain)
  return { iv: toBase64(iv), data: toBase64(new Uint8Array(data)) }
}

export async function unseal(key: CryptoKey, sealed: Sealed): Promise<unknown> {
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(sealed.iv) },
    key,
    fromBase64(sealed.data),
  )
  return JSON.parse(new TextDecoder().decode(plain))
}

const isBase64 = (v: unknown, max: number): v is string =>
  isText(v, max) && v.length > 0 && v.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(v)

const isBytes = (v: unknown, count: number): v is string =>
  isBase64(v, 200) && atob(v).length === count

/** 次数太小会削弱密码，太大会让页面卡死，都不接受 */
export function parseBox(raw: unknown): KeyBox | undefined {
  if (!isObject(raw)) return undefined
  const { iterations, salt, iv, wrapped } = raw
  if (!isInt(iterations, ITERATIONS, MAX_ITERATIONS)) return undefined
  if (!isBytes(salt, SALT_BYTES) || !isBytes(iv, IV_BYTES)) return undefined
  // AES-GCM 在密钥后面多带 16 字节校验码
  if (!isBytes(wrapped, KEY_BYTES + 16)) return undefined
  return { iterations, salt, iv, wrapped }
}

export function parseSealed(raw: unknown): Sealed | undefined {
  if (!isObject(raw)) return undefined
  const { iv, data } = raw
  return isBytes(iv, IV_BYTES) && isBase64(data, MAX_DATA) ? { iv, data } : undefined
}
