import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

/**
 * Encrypts two-step sign-in secrets before they are stored, so a copy of the database alone cannot
 * generate anyone's codes. AES-256-GCM also detects if the stored value has been altered.
 * The key is the MFA_ENCRYPTION_KEY App Setting (later in Key Vault): 32 random bytes in base64.
 */
function key() {
  const value = Buffer.from(process.env.MFA_ENCRYPTION_KEY ?? '', 'base64')
  if (value.length !== 32) throw new Error('MFA_ENCRYPTION_KEY must be 32 bytes in base64')
  return value
}

export function encrypt(text: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(), iv)
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString('base64')).join('.')
}

export function decrypt(stored: string) {
  const [iv, tag, encrypted] = stored.split('.').map((part) => Buffer.from(part, 'base64'))
  const decipher = createDecipheriv('aes-256-gcm', key(), iv, { authTagLength: 16 })
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8')
}
