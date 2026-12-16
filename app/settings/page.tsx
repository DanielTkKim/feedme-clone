import { redirect } from 'next/navigation'

import { ProfileForm } from '@/components/profile-form'
import { createClient } from '@/lib/supabase/server'

export default async function SettingsPage() {
  const supabase = await createClient()

  // 서버에서 검증된 신원만 사용합니다.
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) {
    redirect('/auth/login?next=/settings')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('display_name, email')
    .eq('id', data.claims.sub)
    .single()

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-12">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">설정</h1>
      <ProfileForm
        email={profile?.email ?? ''}
        initialDisplayName={profile?.display_name ?? ''}
      />
    </main>
  )
}
