'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function SpeakerPage() {
  const router = useRouter()
  useEffect(() => {
    router.replace('/recorder')
  }, [router])
  return null
}