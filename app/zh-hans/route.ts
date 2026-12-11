import { localizedHomeResponse } from '@/lib/localized-home-response'

export const dynamic = 'force-static'

export function GET() {
  return localizedHomeResponse('zh-Hans')
}
