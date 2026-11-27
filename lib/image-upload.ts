export const MAX_IMAGE_BYTES = 2 * 1024 * 1024

/**
 * Works out an image's type from its first bytes. The file name and the type the browser claims are
 * not trusted. SVG is deliberately not accepted, because an SVG file can contain scripts.
 */
export function detectImageType(bytes: Uint8Array) {
  const startsWith = (signature: number[], offset = 0) =>
    signature.every((byte, i) => bytes[offset + i] === byte)
  const ascii = (text: string) => [...text].map((c) => c.charCodeAt(0))

  if (startsWith([0xff, 0xd8, 0xff])) return { contentType: 'image/jpeg', extension: 'jpg' }
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { contentType: 'image/png', extension: 'png' }
  }
  if (startsWith(ascii('RIFF')) && startsWith(ascii('WEBP'), 8)) {
    return { contentType: 'image/webp', extension: 'webp' }
  }
  return null
}
