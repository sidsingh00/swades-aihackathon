'use client'

import { useEffect, useRef, useState } from 'react'

interface Transcript {
  english: string
  french: string
  timestamp: number
}

export default function ViewerPage() {
  const [transcripts, setTranscripts] = useState<Transcript[]>([])
  const [connected, setConnected] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const wsRef = useRef<WebSocket | null>(null)

  useEffect(() => {
    function connect() {
      const ws = new WebSocket('ws://localhost:3000')
      wsRef.current = ws

      ws.onopen = () => {
        setConnected(true)
        console.log('WS connected')
      }

      ws.onclose = () => {
        setConnected(false)
        console.log('WS disconnected, retrying in 2s...')
        setTimeout(connect, 2000) // auto-reconnect
      }

      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data)
        if (msg.type === 'transcript') {
          setTranscripts((prev) => [...prev, {
            english: msg.english,
            french: msg.french,
            timestamp: msg.timestamp,
          }])
          setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
        }
      }
    }

    connect()

    return () => {
      wsRef.current?.close()
    }
  }, [])

  return (
    <main className="min-h-screen bg-black text-white flex flex-col">
      <div className="flex items-center justify-between p-6 border-b border-gray-800">
        <h1 className="text-2xl font-bold">📺 Live Transcription</h1>
        <div className="flex items-center gap-3">
          <span className="text-gray-500 text-sm">{transcripts.length} chunk{transcripts.length !== 1 ? 's' : ''}</span>
          <span className={`text-sm px-3 py-1 rounded-full ${
            connected ? 'bg-green-800 text-green-300' : 'bg-red-900 text-red-300'
          }`}>
            {connected ? '🟢 Live' : '🔴 Reconnecting...'}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4 max-w-3xl mx-auto w-full">
        {transcripts.length === 0 && (
          <p className="text-gray-500 text-center mt-20">
            ⏳ Waiting for speaker... chunks appear every 5s
          </p>
        )}

        {transcripts.map((t, i) => (
          <div
            key={t.timestamp}
            className="bg-gray-900 rounded-xl p-4 border border-gray-700 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500 font-mono">Chunk #{i + 1}</span>
              <span className="text-xs text-gray-500">
                {new Date(t.timestamp).toLocaleTimeString()}
              </span>
            </div>

            <div>
              <span className="text-xs text-blue-400 font-semibold uppercase tracking-wide">
                🇬🇧 English
              </span>
              <p className="text-white text-lg leading-relaxed mt-1">{t.english}</p>
            </div>

            <div className="border-t border-gray-700 pt-3">
              <span className="text-xs text-purple-400 font-semibold uppercase tracking-wide">
                🇫🇷 French
              </span>
              <p className="text-purple-200 text-lg leading-relaxed mt-1">{t.french}</p>
            </div>
          </div>
        ))}

        <div ref={bottomRef} />
      </div>
    </main>
  )
}