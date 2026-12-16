'use client'

import { useRouter } from 'next/navigation'

import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'

export function LogoutButton() {
  const router = useRouter()

  const logout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
    // 서버에서 렌더링되는 헤더를 로그아웃 상태로 갱신합니다.
    router.refresh()
  }

  return (
    <Button variant="outline" size="sm" onClick={logout}>
      로그아웃
    </Button>
  )
}
