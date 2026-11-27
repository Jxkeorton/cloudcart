import { Button } from '@/components/ui/button'
import { googleSignInAction } from '@/lib/auth/actions'

export default function GoogleButton({ next }: { next: string }) {
  return (
    <>
      <form action={googleSignInAction}>
        <input type="hidden" name="next" value={next} />
        <Button type="submit" size="lg" variant="outline" className="w-full">
          Continue with Google
        </Button>
      </form>
      <p className="my-6 text-center text-sm text-muted-foreground">or use email</p>
    </>
  )
}
