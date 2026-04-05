'use client'

import { useEffect, useRef, useState } from 'react'
import { useRecorder } from '@/hooks/use-recorder'
import { LiveWaveform } from '@/components/ui/live-waveform'

const SERVER_URL = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'

export default function RecorderPage() {
  const { status, start, stop, pause, resume, chunks, elapsed, stream, clearChunks } = useRecorder({ chunkDuration: 5 })
  const uploadedIds = useRef<Set<string>>(new Set())
  const [transcriptions, setTranscriptions] = useState<Record<string, string>>({})
  const [uploadStatus, setUploadStatus] = useState<Record<string, 'pending' | 'sent' | 'error'>>({})

  useEffect(() => {
    const latest = chunks[chunks.length - 1]
    if (!latest) return
    if (uploadedIds.current.has(latest.id)) return
    uploadedIds.current.add(latest.id)

    // Mark as pending immediately
    setUploadStatus((prev) => ({ ...prev, [latest.id]: 'pending' }))

    fetch(`${SERVER_URL}/transcribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'audio/wav' },
      body: latest.blob,
    })
      .then((r) => r.json())
      .then((d) => {
        setTranscriptions((prev) => ({ ...prev, [latest.id]: d.english || '' }))
        setUploadStatus((prev) => ({ ...prev, [latest.id]: 'sent' }))
      })
      .catch(() => {
        setUploadStatus((prev) => ({ ...prev, [latest.id]: 'error' }))
      })
  }, [chunks])

  const fmt = (s: number) => {
    const m = Math.floor(s / 60).toString().padStart(2, '0')
    const sec = (s % 60).toFixed(1).padStart(4, '0')
    return `${m}:${sec}`
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 p-8">

      {/* Recorder Card */}
      <div className="w-full max-w-xl border rounded-2xl p-6 flex flex-col gap-4">
        <div>
          <h2 className="text-xl font-semibold">Recorder</h2>
          <p className="text-sm text-muted-foreground">16 kHz / 16-bit PCM WAV — chunked every 5 s</p>
        </div>

        {/* Waveform */}
        <div className="border rounded-lg overflow-hidden h-16">
          <LiveWaveform stream={stream} />
        </div>

        {/* Timer */}
        <div className="text-center text-4xl font-mono font-bold">{fmt(elapsed)}</div>

        {/* Controls */}
        <div className="flex justify-center gap-3">
          {status === 'idle' && (
            <button onClick={start} className="px-6 py-2 bg-primary text-primary-foreground rounded-lg font-medium">
              🎙 Record
            </button>
          )}
          {status === 'requesting' && (
            <span className="text-muted-foreground">Requesting mic...</span>
          )}
          {(status === 'recording' || status === 'paused') && (
            <>
              <button onClick={stop} className="flex items-center gap-2 px-4 py-2 border rounded-lg">
                ⏹ Stop
              </button>
              {status === 'recording' ? (
                <button onClick={pause} className="flex items-center gap-2 px-4 py-2 border rounded-lg">
                  ⏸ Pause
                </button>
              ) : (
                <button onClick={resume} className="flex items-center gap-2 px-4 py-2 border rounded-lg">
                  ▶ Resume
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Chunks list — all chunks persist, newest at bottom */}
      {chunks.length > 0 && (
        <div className="w-full max-w-xl border rounded-2xl p-6 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">Chunks</h2>
              <p className="text-sm text-muted-foreground">{chunks.length} recorded</p>
            </div>
            <button
              onClick={() => {
                clearChunks()
                setTranscriptions({})
                setUploadStatus({})
              }}
              className="text-sm text-red-500 hover:underline"
            >
              🗑 Clear all
            </button>
          </div>

          {/* All chunks stacked — never removed */}
          <div className="flex flex-col gap-2 max-h-[500px] overflow-y-auto pr-1">
            {chunks.map((c, i) => (
              <div key={c.id} className="border rounded-lg px-4 py-3 flex flex-col gap-1">
                {/* Top row */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-muted-foreground text-sm">#{i + 1}</span>
                    <span className="font-medium text-sm">{c.duration.toFixed(1)}s</span>
                    <span className="text-xs text-muted-foreground">⏱ 16kHz PCM</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      uploadStatus[c.id] === 'sent'
                        ? 'bg-green-100 text-green-700'
                        : uploadStatus[c.id] === 'error'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {uploadStatus[c.id] === 'sent' ? '✅ sent'
                        : uploadStatus[c.id] === 'error' ? '❌ error'
                        : '⏳ pending'}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <a href={c.url} target="_blank" rel="noreferrer" className="p-1 text-sm">▶</a>
                    <a href={c.url} download={`chunk-${i + 1}.wav`} className="p-1 text-sm">⬇</a>
                  </div>
                </div>

                {/* Transcription text — shows as it comes in */}
                {transcriptions[c.id] ? (
                  <p className="text-sm text-muted-foreground pl-1 mt-1">
                    {transcriptions[c.id]}
                  </p>
                ) : uploadStatus[c.id] === 'pending' ? (
                  <p className="text-xs text-yellow-500 pl-1 mt-1 animate-pulse">
                    transcribing...
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Link to viewer */}
      <a href="/viewer" className="text-blue-500 underline text-sm" target="_blank">
        Open Viewer page →
      </a>
    </div>
  )
}