import type { Metadata } from 'next'
import Link from 'next/link'
import Container from '@/components/Container'
import SectionHeading from '@/components/SectionHeading'

export const metadata: Metadata = {
  title: 'Privacy notice',
  description: 'What CloudCart collects, why, how long it is kept and who else handles it.',
}

const h2 = 'mt-10 mb-3 font-display text-3xl font-extrabold tracking-wide uppercase italic text-ink-700'
const link = 'font-semibold underline underline-offset-4'

const data = [
  ['Account', 'Name, email address, and a password hash (never the password itself). Google sign-in adds a link to your Google account, not your Google password.', 'To let you sign in and see your orders.', 'Until you delete your account.'],
  ['Two-step sign-in', 'A secret for your authenticator app, stored encrypted.', 'To protect your account if your password is stolen.', 'Until you turn it off or delete your account.'],
  ['Orders', 'What you bought, the total, your email, name and delivery address, and the payment method type (card or Link).', 'To take payment, deliver, and show your order tracking.', 'Order records are kept as accounting records. If you delete your account, your name, email and address are removed from them.'],
  ['Wishlist', 'The products you saved.', 'To show your saved products.', 'Until you remove them or delete your account.'],
  ['Basket', 'What is in your basket, saved in your browser only.', 'So your basket survives a page refresh.', 'In your browser until you clear it or check out. We do not receive it until you start checkout.'],
  ['Security records', 'A scrambled (hashed) form of your email or network address, with the time, for recent sign-in attempts.', 'To slow down people guessing passwords.', 'Each row is useful for at most an hour, and old rows are cleared within a day.'],
  ['Server logs', 'Technical errors and webhook event ids. No passwords, card details or keys.', 'To find and fix faults.', 'Kept by Azure for the retention period configured on the app.'],
]

const processors = [
  ['Microsoft Azure', 'Hosts the website, the database and the product images.', 'United Kingdom or Europe, depending on the region chosen when it is set up.'],
  ['Stripe', 'Takes payment. You type your card details on Stripe’s page. CloudCart never sees or stores them.', 'Stripe is a controller for payment data in its own right. See its privacy policy.'],
  ['Google', 'Only if you choose “Sign in with Google”. Shares your name and email address with us.', 'See Google’s privacy policy.'],
]

export default function Privacy() {
  return (
    <Container className="py-12 md:py-20">
      <SectionHeading as="h1" eyebrow="Your data" title="Privacy notice">
        CloudCart is a coursework demonstration store. It runs in test mode and no real payments are taken.
        This page explains how personal data is handled anyway, as a real shop would have to.
      </SectionHeading>

      <div className="mt-10 max-w-3xl text-lg leading-relaxed text-ink-700">
        <h2 className={h2}>Who is responsible</h2>
        <p>
          The student who built this site is responsible for it. Questions go to the address on the{' '}
          <Link href="/contact" className={link}>
            contact page
          </Link>
          .
        </p>

        <h2 className={h2}>What we collect and why</h2>
        <p>
          We collect only what the shop needs to work. We do not sell your data, send marketing emails or
          use advertising or analytics trackers.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[40rem] border-collapse text-left text-base">
            <caption className="sr-only">Personal data collected by CloudCart</caption>
            <thead>
              <tr className="border-b-2">
                <th scope="col" className="py-2 pr-4">What</th>
                <th scope="col" className="py-2 pr-4">Details</th>
                <th scope="col" className="py-2 pr-4">Why</th>
                <th scope="col" className="py-2">How long</th>
              </tr>
            </thead>
            <tbody>
              {data.map(([what, details, why, how]) => (
                <tr key={what} className="border-b align-top">
                  <th scope="row" className="py-3 pr-4 font-semibold">{what}</th>
                  <td className="py-3 pr-4">{details}</td>
                  <td className="py-3 pr-4">{why}</td>
                  <td className="py-3">{how}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4">
          The legal basis is that it is needed to provide the service you ask for (a contract) and, for
          the security records and sales records, our legitimate interest and legal obligations.
        </p>

        <h2 className={h2}>Cookies</h2>
        <p>
          CloudCart uses only <strong>essential cookies</strong>: an encrypted cookie that keeps you signed
          in (it expires after 8 hours) and short-lived cookies the sign-in system uses to keep the sign-in
          process safe. They are needed for the site to work, so there is no cookie banner. We set no
          advertising, analytics or tracking cookies. Your basket is kept in your browser’s local storage,
          which also never leaves your device until you check out.
        </p>

        <h2 className={h2}>Who else handles your data</h2>
        <ul className="mt-2 space-y-3">
          {processors.map(([name, what, where]) => (
            <li key={name}>
              <strong>{name}</strong>: {what} {where}
            </li>
          ))}
        </ul>
        <p className="mt-4">All traffic to the site is encrypted (HTTPS), and the database connection is encrypted.</p>

        <h2 className={h2}>Your rights</h2>
        <ul className="mt-2 list-disc space-y-2 pl-6">
          <li>
            <strong>See and take a copy:</strong> signed-in customers can use “Download my data” on the{' '}
            <Link href="/account" className={link}>account page</Link>.
          </li>
          <li>
            <strong>Delete:</strong> use “Delete my account” on the same page. Your account, sign-in
            details and wishlist are removed straight away. Past orders stay for accounting but lose your
            name, email and address.
          </li>
          <li>
            <strong>Correct or object:</strong> contact us. Orders placed as a guest are not linked to an
            account, so contact us to find or erase those.
          </li>
          <li>
            <strong>Complain:</strong> you can complain to the Information Commissioner’s Office (ico.org.uk).
          </li>
        </ul>
      </div>
    </Container>
  )
}
