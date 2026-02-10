import { execFile } from 'node:child_process'
import path from 'node:path'

const sanitizeAgQuery = (value) =>
  value.replace(/[^a-z0-9 ]/gi, '').replace(/\s+/g, ' ').trim()

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const rawQuery = searchParams.get('query') || ''
  const sanitizedQuery = sanitizeAgQuery(rawQuery)

  if (!sanitizedQuery) {
    return new Response('Query ag kosong.', { status: 400 })
  }

  const dataDir = path.join(process.cwd(), 'public', 'data')

  return new Promise((resolve) => {
    execFile(
      'ag',
      [sanitizedQuery],
      { cwd: dataDir, maxBuffer: 1024 * 1024 },
      (error, stdout, stderr) => {
        if (error) {
          resolve(new Response(stderr || 'ag gagal dijalankan.', { status: 500 }))
          return
        }
        resolve(
          new Response(stdout || 'Tidak ada hasil.', {
            status: 200,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          })
        )
      }
    )
  })
}
