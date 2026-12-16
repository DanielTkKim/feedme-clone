'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'

export function ProfileForm({
  email,
  initialDisplayName,
}: {
  email: string
  initialDisplayName: string
}) {
  const [displayName, setDisplayName] = useState(initialDisplayName)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setMessage(null)

    const supabase = createClient()
    const { data: claims } = await supabase.auth.getClaims()
    const userId = claims?.claims.sub
    if (!userId) {
      setMessage({ type: 'error', text: '로그인이 필요합니다.' })
      setIsSaving(false)
      return
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({ display_name: displayName.trim() || null })
      .eq('id', userId)
      .select('id')

    if (error) {
      setMessage({ type: 'error', text: error.message })
    } else if (!data?.length) {
      setMessage({ type: 'error', text: '프로필을 저장하지 못했습니다.' })
    } else {
      setMessage({ type: 'success', text: '저장했습니다.' })
      router.refresh()
    }
    setIsSaving(false)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-medium text-lg tracking-normal">프로필</CardTitle>
        <CardDescription>표시 이름만 바꿀 수 있습니다.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <div className="grid gap-2">
            <Label htmlFor="email">이메일</Label>
            <Input id="email" type="email" value={email} readOnly disabled />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="display-name">표시 이름</Label>
            <Input
              id="display-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>
          {message && (
            <p
              role={message.type === 'error' ? 'alert' : 'status'}
              className={
                message.type === 'error' ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'
              }
            >
              {message.text}
            </p>
          )}
          <Button type="submit" disabled={isSaving}>
            {isSaving ? '저장 중...' : '저장'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
