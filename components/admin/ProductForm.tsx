import ImageField from '@/components/admin/ImageField'
import ActionForm from '@/components/auth/ActionForm'
import Field from '@/components/auth/Field'
import { saveProductAction } from '@/lib/admin/actions'
import { storageConfigured } from '@/lib/storage'
import type { Category, Product } from '@/lib/types'

const control = 'w-full rounded-md border border-input bg-transparent px-3 py-2 text-base'

/** The add and edit form. Stock is only asked for new products: afterwards it is edited in the table. */
export default function ProductForm({ categories, product }: { categories: Category[]; product?: Product }) {
  return (
    <div className="max-w-xl">
      <ActionForm action={saveProductAction} submit={product ? 'Save changes' : 'Add product'}>
        {product && <input type="hidden" name="id" value={product.id} />}
        <Field label="Name" name="name" maxLength={200} defaultValue={product?.name} />
        <div>
          <label htmlFor="description" className="mb-1.5 block font-semibold">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            required
            maxLength={2000}
            rows={4}
            defaultValue={product?.description}
            className={control}
          />
        </div>
        <Field
          label="Price in pounds"
          name="price"
          inputMode="decimal"
          pattern="\d{1,6}(\.\d{1,2})?"
          defaultValue={product?.price.toFixed(2)}
        />
        <div>
          <label htmlFor="category" className="mb-1.5 block font-semibold">
            Category
          </label>
          <select id="category" name="category" required defaultValue={product?.categorySlug ?? ''} className={control}>
            <option value="" disabled>
              Choose a category
            </option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        {!product && <Field label="Stock" name="stock" type="number" min={0} max={999999} defaultValue={0} />}
        {storageConfigured() ? (
          <ImageField label={product ? 'Replace image (optional)' : 'Image (optional)'} />
        ) : (
          <p className="rounded-lg bg-surface p-3 text-sm">Image upload appears once storage is set up.</p>
        )}
      </ActionForm>
    </div>
  )
}
