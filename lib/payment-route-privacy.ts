export const PRIVATE_PAYMENT_HEADERS = {
  'Cache-Control': 'private, no-store, max-age=0',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow',
  Vary: 'Cookie',
}
export function privatePaymentPathname(path: string) {
  try { return decodeURIComponent(path).toLowerCase() } catch { return path.toLowerCase() }
}
export function isPrivatePaymentPath(value: string) {
  const path = privatePaymentPathname(value)
  return path === '/founders' || path.startsWith('/founders/') || path === '/payment' || path.startsWith('/payment/') || path === '/founders/submissions' || path.startsWith('/founders/submissions/')
}
export function isCheckoutReturnPath(value: string) {
  const path = privatePaymentPathname(value)
  return path === '/payment/success' || path === '/payment/cancelled'
}
export function hasPrivateQuery(url: URL, isRscTransport = false) {
  return Array.from(url.searchParams.keys()).some(key => !isRscTransport || key !== '_rsc')
}
