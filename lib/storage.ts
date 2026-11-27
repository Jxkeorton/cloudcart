/**
 * Product images are kept in Azure Blob Storage, not on the web server: every instance can reach
 * them, and they survive deployments and scaling in.
 */
import { randomUUID } from 'node:crypto'
import { BlobServiceClient } from '@azure/storage-blob'

export const storageConfigured = () => Boolean(process.env.AZURE_STORAGE_CONNECTION_STRING)

/** Uploads an image and returns its public address. */
export async function uploadProductImage(bytes: Buffer, type: { contentType: string; extension: string }) {
  const connection = process.env.AZURE_STORAGE_CONNECTION_STRING
  if (!connection) throw new Error('AZURE_STORAGE_CONNECTION_STRING is not set')

  const container = BlobServiceClient.fromConnectionString(connection).getContainerClient(
    process.env.AZURE_STORAGE_CONTAINER || 'product-images',
  )
  // "blob" access: anyone may read an image by its address, but cannot list or change anything.
  await container.createIfNotExists({ access: 'blob' })

  // A new random name for every upload, so browsers and the CDN can safely cache it for a year.
  const blob = container.getBlockBlobClient(`${randomUUID()}.${type.extension}`)
  await blob.uploadData(bytes, {
    blobHTTPHeaders: {
      blobContentType: type.contentType,
      blobCacheControl: 'public, max-age=31536000, immutable',
    },
  })
  return blob.url
}
