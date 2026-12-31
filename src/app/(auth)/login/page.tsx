'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Crown, Mail, Lock, ArrowRight, Eye, EyeOff } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { useAppStore } from '@/stores/app.store'
import { emailToId, setCurrentUserId } from '@/lib/utils/userStorage'
import { openProfile } from '@/lib/utils/profile'
import { resetAllStores, rehydrateAllStores } from '@/lib/utils/rehydrateStores'

export default function LoginPage() {
  const router = useRouter()
  const { setUser } = useAppStore()
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) { setError('Completa todos los campos'); return }
    setError('')
    setLoading(true)
    await new Promise(r => setTimeout(r, 700))
    setLoading(false)

    const firstName = email.split('@')[0]
    const name = firstName.charAt(0).toUpperCase() + firstName.slice(1)

    const uid = emailToId(email)
    // Disable storage writes during reset so no stale data is flushed
    setCurrentUserId(null)
    resetAllStores()
    // Point storage at the new user before rehydrate
    setCurrentUserId(uid)
    setUser(openProfile(uid, email, name))
    rehydrateAllStores()

    router.push('/dashboard')
  }

  return (
    <div className="flex flex-col items-center gap-6 max-w-sm mx-auto w-full">
      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center gap-3"
      >
        <div className="w-16 h-16 rounded-2xl gradient-hero flex items-center justify-center ">
          <Crown size={32} className="text-white" />
        </div>
        <div className="text-center">
          <h1 className="text-h1 text-ink">Kingdom OS</h1>
          <p className="text-body text-muted mt-0.5">Tu sistema operativo de vida</p>
        </div>
      </motion.div>

      {/* Form */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="w-full"
      >
        <div className="bg-card border border-line rounded-2xl shadow-lg p-6">
          <h2 className="text-h3 text-ink mb-6">Iniciar sesión</h2>

          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mb-4 px-3 py-2 rounded-lg bg-danger/10 border border-danger/30 text-danger text-sm"
            >
              {error}
            </motion.div>
          )}

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <Input
              label="Email"
              type="email"
              placeholder="tu@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              icon={<Mail size={14} />}
              required
            />

            <div className="relative">
              <Input
                label="Contraseña"
                type={showPass ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                icon={<Lock size={14} />}
                required
              />
              <button aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 bottom-2.5 text-muted hover:text-muted transition-colors"
              >
                {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>

            <Button type="submit" variant="glow" className="w-full mt-1" loading={loading}>
              Entrar al Kingdom <ArrowRight size={14} />
            </Button>
          </form>

        </div>
      </motion.div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="text-sm text-muted"
      >
        ¿No tienes cuenta?{' '}
        <Link href="/register" className="text-brand hover:text-brand font-medium transition-colors">
          Regístrate gratis
        </Link>
      </motion.p>
    </div>
  )
}
