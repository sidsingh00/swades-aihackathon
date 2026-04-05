import 'dotenv/config'
import { createServer } from 'node:http'
import { WebSocketServer, WebSocket } from 'ws'
import Groq from 'groq-sdk'
import { writeFileSync, unlinkSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })
const viewers = new Set<WebSocket>()

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

async function transcribeAndTranslate(audioBuffer: Buffer, ext: string): Promise<{ english: string, french: string }> {
  const tmpFile = join(tmpdir(), `chunk-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`)

  try {
    writeFileSync(tmpFile, audioBuffer)
    console.log(`📁 Saved as .${ext}, size: ${audioBuffer.length} bytes`)

    const { default: fs } = await import('node:fs')

    // Step 1: Transcribe
    const transcription = await groq.audio.translations.create({
      file: fs.createReadStream(tmpFile),
      model: 'whisper-large-v3',
      response_format: 'json',
    })
    const english = (transcription as any).text.trim()
    console.log('✅ English:', english)

    if (!english) return { english: '', french: '' }

    // Step 2: Translate to French using working model
    const translation = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        {
          role: 'system',
          content: 'You are a translator. Translate the given English text to French. Reply with ONLY the French translation, nothing else. No explanations.',
        },
        {
          role: 'user',
          content: english,
        },
      ],
    })

    const french = translation.choices[0]?.message?.content?.trim() || english
    console.log('🇫🇷 French:', french)

    return { english, french }
  } finally {
    try { if (existsSync(tmpFile)) unlinkSync(tmpFile) } catch {}
  }
}

const server = createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, corsHeaders)
    res.end()
    return
  }

  if (req.method === 'POST' && req.url === '/transcribe') {
    const chunks: Buffer[] = []

    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', async () => {
      const audioBuffer = Buffer.concat(chunks)
      console.log(`📦 Chunk received, size: ${audioBuffer.length} bytes`)

      // Skip tiny chunks (silence)
      if (audioBuffer.length < 10000) {
        console.log('⏭ Skipping tiny chunk')
        res.writeHead(200, { 'Content-Type': 'application/json', ...corsHeaders })
        res.end(JSON.stringify({ ok: true, skipped: true }))
        return
      }

      // Detect format from magic bytes
      // WAV starts with RIFF, WebM starts with 0x1a45dfa3
      const isWav = audioBuffer[0] === 0x52 && audioBuffer[1] === 0x49 && audioBuffer[2] === 0x46 && audioBuffer[3] === 0x46
      const ext = isWav ? 'wav' : 'webm'
      console.log(`🎵 Detected format: .${ext}`)

      try {
        const { english, french } = await transcribeAndTranslate(audioBuffer, ext)

        if (english) {
          const message = JSON.stringify({
            type: 'transcript',
            english,
            french,
            timestamp: Date.now(),
          })
          for (const viewer of viewers) {
            if (viewer.readyState === WebSocket.OPEN) {
              viewer.send(message)
            }
          }
        }

        res.writeHead(200, { 'Content-Type': 'application/json', ...corsHeaders })
        res.end(JSON.stringify({ ok: true, english, french }))
      } catch (err) {
        console.error('Transcription error:', err)
        res.writeHead(500, corsHeaders)
        res.end(JSON.stringify({ error: 'Transcription failed' }))
      }
    })
    return
  }

  res.writeHead(200, { 'Content-Type': 'application/json', ...corsHeaders })
  res.end(JSON.stringify({ status: 'ok' }))
})

const wss = new WebSocketServer({ server })
wss.on('connection', (ws) => {
  viewers.add(ws)
  console.log(`👤 Viewer connected. Total: ${viewers.size}`)
  ws.send(JSON.stringify({ type: 'connected', message: 'Listening for transcriptions...' }))
  ws.on('close', () => {
    viewers.delete(ws)
    console.log(`👤 Viewer disconnected. Total: ${viewers.size}`)
  })
})

const PORT = process.env.PORT || 3000
server.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`)
  console.log(`🔌 WebSocket ready at ws://localhost:${PORT}`)
})