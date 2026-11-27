import { hash, verify } from '@node-rs/argon2'

// Argon2id (the library's default) with the minimum settings OWASP recommends. It is deliberately
// slow and memory hungry, so stolen hashes are expensive to guess.
const options = { memoryCost: 19_456, timeCost: 2, parallelism: 1 }

export const hashPassword = (password: string) => hash(password, options)

let dummyHash: Promise<string> | undefined

/**
 * Checks a password. When there is no account (or it has no password) a dummy hash is checked
 * anyway, so the response time does not reveal which email addresses are registered.
 */
export async function verifyPassword(storedHash: string | null | undefined, password: string) {
  if (storedHash) return verify(storedHash, password)
  dummyHash ??= hashPassword('not-a-real-password')
  await verify(await dummyHash, password)
  return false
}
