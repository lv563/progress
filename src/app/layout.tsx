import type { Metadata, Viewport } from 'next'
import { Hanken_Grotesk } from 'next/font/google'
import './globals.css'

const hanken = Hanken_Grotesk({ subsets: ['latin'], variable: '--font-hanken', display: 'swap' })

export const metadata: Metadata = {
  title: 'Kingdom OS — Tu sistema operativo de vida',
  description: 'Organiza tu vida completa: hábitos, productividad, ministerio, físico y más.',
  icons: { icon: '/favicon.ico' },
}

export const viewport: Viewport = {
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#F4F6F3' }, { media: '(prefers-color-scheme: dark)', color: '#0F1412' }],
}

// Runs before the first paint. Dark unless light was chosen in Settings (saved from version 1 on).
const themeScript = `try{var s=JSON.parse(localStorage.getItem('kingdom-app')||'{}');if(!(s.version>=1&&s.state&&s.state.theme==='light'))document.documentElement.classList.add('dark')}catch(e){document.documentElement.classList.add('dark')}`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={hanken.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans">{children}</body>
    </html>
  )
}
