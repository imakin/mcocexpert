import './globals.css'

export const metadata = {
  title: 'mcocdata',
  description: 'Search and preview data files'
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
