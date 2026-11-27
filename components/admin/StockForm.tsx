'use client'
import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { setStockAction } from '@/lib/admin/actions'

/** Edit a product's stock directly in the table. */
export default function StockForm({ id, name, stock }: { id: string; name: string; stock: number }) {
  const [state, action, pending] = useActionState(setStockAction, {})

  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <Input
        name="stock"
        type="number"
        min={0}
        max={999999}
        required
        defaultValue={stock}
        aria-label={`Stock of ${name}`}
        className="w-24"
      />
      <Button type="submit" size="sm" variant="outline" disabled={pending} aria-label={`Save stock of ${name}`}>
        Save
      </Button>
      <span role="status" className="text-sm font-semibold text-ink-700">
        {state.error ?? (state.saved && !pending ? 'Saved' : '')}
      </span>
    </form>
  )
}
