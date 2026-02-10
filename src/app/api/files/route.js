import { readdir } from 'node:fs/promises'
import path from 'node:path'

export async function GET() {
  const dir = path.join(process.cwd(), 'public', 'data', 'excerpts')
  try {
    const entries = await readdir(dir)
    const files = entries.map((name) => `/data/excerpts/${name}`)
    return Response.json({ files })
  } catch (error) {
    return Response.json({ files: [] }, { status: 200 })
  }
}
