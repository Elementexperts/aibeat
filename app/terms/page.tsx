import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Terms of Use, Payments & Refunds',
  description: 'AIBeat’s site terms, Spotlight payment and invoice information, and 14-day satisfaction and duplicate-payment refund policy.',
  alternates: { canonical: '/terms' },
  robots: { index: false, follow: false },
}

const sections = [
  ['using-aibeat', 'Using AIBeat'],
  ['submissions', 'Submissions and editorial review'],
  ['paid-services', 'Paid placements and delivery'],
  ['payments', 'Payments, receipts and invoices'],
  ['refunds', 'Refunds and cancellations'],
  ['request-a-refund', 'How to request a refund'],
  ['rights', 'Site content and your rights'],
  ['contact', 'Contact and changes'],
] as const

const businessName = 'AIBeat Technologies'
const operatorName = 'Nomoz Fayzullaev'
const supportEmail = 'hello@aibeat.dev'
const supportPhone = '+1 (940) 604-6480'
const supportPhoneHref = 'tel:+19406046480'
const refundEmail = 'mailto:hello@aibeat.dev?subject=AIBeat%20refund%20request'
const invoiceEmail = 'mailto:hello@aibeat.dev?subject=AIBeat%20invoice%20request'
const sectionStyle = 'scroll-mt-28 border-t border-border py-6'

export default function TermsPage() {
  return (
    <div className="editorial-page min-h-screen">
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 md:py-14">
        <nav aria-label="Breadcrumb" className="mb-6 text-xs font-mono text-ink-3">
          <Link href="/" className="underline underline-offset-4 hover:text-ink">Home</Link>
          <span aria-hidden="true"> / </span>
          <span aria-current="page">Terms &amp; Refunds</span>
        </nav>
        <header className="max-w-3xl">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-ink-3">AIBeat policies · Draft for review</p>
          <h1 className="font-serif text-3xl font-bold text-ink sm:text-5xl">Terms of Use, Payments &amp; Refunds</h1>
          <p className="mt-4 text-base leading-7 text-ink-2">What to expect when you use AIBeat, submit a tool, or buy a paid placement.</p>
        </header>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            ['14-day satisfaction promise', 'Request a full refund within 14 calendar days after your standard paid placement first goes live.'],
            ['Duplicate payments', 'If we confirm two completed payments for the same order, the extra payment is refunded.'],
            ['Receipts and invoices', 'Use the original checkout email or ask us to help resend the available document.'],
          ].map(([label, detail]) => (
            <div key={label} className="min-w-0 rounded-2xl border border-border bg-paper-2 p-5">
              <p className="font-semibold text-ink">{label}</p>
              <p className="mt-2 text-sm leading-6 text-ink-2">{detail}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 grid min-w-0 gap-7 md:grid-cols-[200px_minmax(0,1fr)] md:gap-10">
          <nav aria-label="On this page" className="self-start rounded-2xl border border-border p-4 md:sticky md:top-28">
            <p className="mb-2 font-semibold text-ink">On this page</p>
            <ul className="space-y-1 text-sm text-ink-2">
              {sections.map(([id, title]) => (
                <li key={id}><a href={`#${id}`} className="block rounded px-1 py-1 underline-offset-4 hover:text-ink hover:underline focus-visible:outline focus-visible:outline-2">{title}</a></li>
              ))}
            </ul>
          </nav>

          <article className="article-body min-w-0">
            <section id="using-aibeat" className={sectionStyle}>
              <h2>Using AIBeat</h2>
              <p>These terms cover the AIBeat website at <Link href="/">aibeat.dev</Link>, its directory and editorial content, and the paid promotional services described here. {operatorName} operates aibeat.dev under the business name {businessName}. In these terms, “AIBeat” refers to this service and its operator. The seller identified at checkout is responsible for the sale as described under Payments below.</p>
              <p>Use AIBeat lawfully. Do not impersonate anyone, submit misleading material, spam the platform, infringe anyone’s rights, or interfere with the website or its security. You must be able to enter a binding agreement to purchase an AIBeat service. If you purchase for an organization, you confirm you can act for it.</p>
            </section>
            <section id="submissions" className={sectionStyle}>
              <h2>Submissions and editorial review</h2>
              <p>Submit accurate product details and only share materials you own or have permission to use. You keep ownership of your materials. You give AIBeat a non-exclusive, royalty-free permission to display, format and excerpt them as needed to review, list or promote your product. You can ask us to correct or remove a listing. This does not recall newsletters already sent or undo sharing by others.</p>
              <p>Free listings are subject to review and may need ownership or badge verification. We may edit, reject, suspend or remove listings for accuracy, relevance, safety, or misuse. A paid submission does not bypass review or buy a Verified badge, an editorial recommendation, or a ranking.</p>
            </section>
            <section id="paid-services" className={sectionStyle}>
              <h2>Paid placements and delivery</h2>
              <p>The <Link href="/spotlight">Spotlight page</Link> describes each standard package. Payment reserves the selected service subject to approval and availability; it does not immediately publish the tool. We verify payment, review the submission and confirm delivery. Placement time is counted from when the paid placement goes live, not when the payment is made.</p>
              <p>Paid placements are labeled. We do not guarantee views, clicks, traffic, leads, sales, SEO results, or editorial or newsletter coverage. Custom campaigns, sponsored articles and newsletter sponsorships are scoped separately in writing. Their order terms apply to the agreed deliverables, subject to mandatory rights and the duplicate-charge policy below.</p>
            </section>
            <section id="payments" className={sectionStyle}>
              <h2>Payments, receipts and invoices</h2>
              <p>Standard Spotlight packages are one-time purchases. Stripe Checkout shows the currency, any eligible discount, and taxes included or added, as applicable, before you pay. If a promo code does not apply, check the total before completing the purchase. AIBeat does not collect your full card number or security code.</p>
              <p>For purchases using Stripe Managed Payments, Stripe acts as the merchant of record and handles transaction-level billing, tax and refund support. Follow the billing or support details shown on your checkout, order confirmation or receipt. For other Stripe checkouts, Stripe processes the payment for the seller identified at checkout. AIBeat remains your point of contact for placement and delivery. The seller details on your receipt apply to that transaction. A Stripe address shown there is not AIBeat’s business or mailing address.</p>
              <p>Save your checkout confirmation and payment reference. For a missing receipt or an available invoice, <a href={invoiceEmail}>email AIBeat</a> from the address used at checkout and include the order or receipt number. We can help locate or resend the available document to the verified buyer. Where Stripe is the issuer, an invoice or billing correction must come from Stripe. If you need a company name, billing address, or tax ID on the invoice, enter it at checkout if available or ask before paying.</p>
            </section>
            <section id="refunds" className={sectionStyle}>
              <h2>Refunds and cancellations</h2>
              <ul>
                <li><strong>14-day satisfaction promise.</strong> If you’re dissatisfied with a standard paid placement, request a refund within 14 calendar days after it first goes live. We’ll refund the amount you actually paid for that placement. We may offer a fix or a replacement slot, but you don’t have to accept it instead of a refund.</li>
                <li><strong>Before the placement goes live.</strong> You can cancel a standard paid placement for a full refund before it goes live. If AIBeat declines the submission or cannot deliver the agreed placement and you don’t accept a replacement, you receive a full refund.</li>
                <li><strong>Duplicate payment.</strong> If we confirm multiple completed payments for the same order, the extra payment is refunded in full. This is not limited to the 14-day window. A pending authorization is not a second completed payment and may disappear when your bank releases it.</li>
                <li><strong>Outside the satisfaction window.</strong> Contact us if delivery was missing or materially different from what was agreed. We’ll review the order and offer the appropriate remedy. Nothing here limits any refund, cancellation or withdrawal right you have under applicable law.</li>
              </ul>
              <p>A refund ends any remaining paid placement for that order. An otherwise eligible free listing is reviewed separately. Refunds go back through the original payment method when supported. Your bank or payment provider controls when the credit appears after it is issued.</p>
            </section>
            <section id="request-a-refund" className={sectionStyle}>
              <h2>How to request a refund</h2>
              <p><a href={refundEmail}>Email us with a refund request</a> from your checkout address. Include your tool name or listing URL, the package, the order or receipt reference, and tell us whether you’re dissatisfied, cancelling, reporting non-delivery or disputing a duplicate payment. For duplicates, include both references if available. Never send full card details, passwords or security codes.</p>
              <p>We’ll check the order and confirm the next step. For a Managed Payments purchase, we may direct you to the support channel on the receipt so the merchant of record can process the refund. You don’t need to pay again while we investigate. If you have already opened a dispute with your bank, let us know so the same payment isn’t refunded twice.</p>
            </section>
            <section id="rights" className={sectionStyle}>
              <h2>Site content and your rights</h2>
              <p>AIBeat’s original editorial content and branding belong to AIBeat or its licensors. Third-party names and logos belong to their respective owners. Browse and share links; ask permission before republishing substantial content or using AIBeat branding to imply endorsement.</p>
              <p>Listings and articles are informational. Third-party products have their own terms, prices and privacy practices. AIBeat is not the seller of a third-party tool just because it appears in the directory or newsletter. See our <Link href="/affiliate-disclosure">Affiliate Disclosure</Link> and <Link href="/privacy">Privacy Policy</Link>.</p>
              <p>We aim to keep the site accurate and available, but content and availability may change. To the extent permitted by law, AIBeat is not responsible for losses caused by relying on third-party listings or using third-party tools. This does not remove responsibility that cannot lawfully be excluded or affect mandatory consumer protections.</p>
            </section>
            <section id="contact" className={sectionStyle}>
              <h2>Contact and changes</h2>
              <p>For questions about these terms, purchases or delivery, contact {businessName} at <a href={`mailto:${supportEmail}`}>{supportEmail}</a> or <a href={supportPhoneHref}>{supportPhone}</a>.</p>
              <p>We may update these terms for future use and orders. Changes do not reduce the rights attached to a past purchase.</p>
            </section>
          </article>
        </div>
      </div>
    </div>
  )
}
