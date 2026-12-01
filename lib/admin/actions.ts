'use server'
/**
 * Admin form handlers. A server action can be called by anyone who knows how, whatever page they
 * are on, so every one checks for an administrator before doing anything.
 */
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth/session'
import { createProduct, setStock, updateProduct } from '@/lib/db/admin'
import { setOrderStatus } from '@/lib/db/orders'
import { MAX_IMAGE_BYTES, detectImageType } from '@/lib/image-upload'
import { logError } from '@/lib/log'
import { nextStatus } from '@/lib/order-status'
import { productSchema, stockSchema } from '@/lib/product-input'
import { storageConfigured, uploadProductImage } from '@/lib/storage'

export type AdminFormState = { error?: string; saved?: boolean }

const PLACEHOLDER = '/images/placeholder.svg'

/** Uploads the chosen image, if any. */
async function saveImage(file: FormDataEntryValue | null): Promise<{ url?: string; error?: string }> {
  if (!(file instanceof File) || file.size === 0) return {}
  if (!storageConfigured()) return { error: 'Image storage is not set up yet.' }
  if (file.size > MAX_IMAGE_BYTES) return { error: 'The image must be 2 MB or smaller.' }

  const bytes = Buffer.from(await file.arrayBuffer())
  const type = detectImageType(bytes)
  if (!type) return { error: 'Choose a JPEG, PNG or WebP image.' }

  try {
    return { url: await uploadProductImage(bytes, type) }
  } catch (error) {
    logError('Image upload failed', error)
    return { error: 'The image could not be uploaded. Try again.' }
  }
}

/** Adds a product, or updates one when the form carries its id. */
export async function saveProductAction(_previous: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin('/admin/products')

  const parsed = productSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  const { name, description, price, category } = parsed.data
  const details = { name, description, pricePence: price, categorySlug: category }

  const id = String(formData.get('id') ?? '')
  const stock = stockSchema.safeParse(formData.get('stock'))
  if (!id && !stock.success) return { error: stock.error.issues[0].message }

  const image = await saveImage(formData.get('image'))
  if (image.error) return { error: image.error }

  try {
    if (id) await updateProduct(id, { ...details, imageUrl: image.url })
    else await createProduct({ ...details, imageUrl: image.url ?? PLACEHOLDER, stock: stock.data! })
  } catch (error) {
    logError('Saving a product failed', error)
    return { error: 'The product could not be saved. Check the details and try again.' }
  }
  redirect('/admin/products')
}

export async function setStockAction(_previous: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin('/admin/products')

  const id = String(formData.get('id') ?? '')
  const stock = stockSchema.safeParse(formData.get('stock'))
  if (!id || !stock.success) return { error: 'Enter a whole number, 0 or more.' }

  await setStock(id, stock.data)
  revalidatePath('/admin/products')
  return { saved: true }
}

/** Moves an order on one step. Does nothing if someone else already changed it. */
export async function advanceOrderAction(formData: FormData) {
  await requireAdmin('/admin/orders')

  const id = String(formData.get('id') ?? '')
  const from = String(formData.get('from') ?? '')
  const to = nextStatus(from)
  if (id && to) await setOrderStatus(id, from, to)
  revalidatePath('/admin/orders')
}
