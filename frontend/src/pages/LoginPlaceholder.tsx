import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Heart, ArrowRight } from 'lucide-react'
import { useAuth } from '@/lib/auth'

const inputClass =
  'w-full bg-black/50 border border-white/[0.08] rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/20'

export function LoginPlaceholder() {
  const navigate = useNavigate()
  const { login, register } = useAuth()

  const [isRegister, setIsRegister] = useState(false)
  const [form, setForm] = useState({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const setField =
    (f: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm({ ...form, [f]: e.target.value })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (isRegister) {
        await register({
          email: form.email,
          password: form.password,
          first_name: form.first_name,
          last_name: form.last_name,
        })
      } else {
        await login(form.email, form.password)
      }
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 justify-center mb-8">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-white text-black">
            <Heart className="w-4 h-4" strokeWidth={2.5} />
          </div>
          <span className="text-lg font-semibold text-white">LifeCoach</span>
        </div>

        <div className="bg-[#1a1a1a] border border-white/[0.06] rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-white mb-1">
            {isRegister ? 'Create Account' : 'Welcome Back'}
          </h2>
          <p className="text-sm text-zinc-500 mb-6">
            {isRegister
              ? 'Start managing your life with AI advisors'
              : 'Login to your personal workspace'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-3">
            {isRegister && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="First Name"
                  value={form.first_name}
                  onChange={setField('first_name')}
                  className={inputClass}
                  required
                />
                <input
                  type="text"
                  placeholder="Last Name"
                  value={form.last_name}
                  onChange={setField('last_name')}
                  className={inputClass}
                  required
                />
              </div>
            )}
            <input
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={setField('email')}
              className={inputClass}
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={form.password}
              onChange={setField('password')}
              className={inputClass}
              required
            />

            {error && (
              <div className="text-red-400 text-xs bg-red-500/10 rounded-lg p-2.5">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-white text-black py-2.5 rounded-lg text-sm font-medium hover:bg-zinc-200 transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                'Loading...'
              ) : isRegister ? (
                <>
                  Create Account <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                'Login'
              )}
            </button>
          </form>

          <p className="mt-4 text-sm text-zinc-500 text-center">
            {isRegister
              ? 'Already have an account?'
              : "Don't have an account?"}{' '}
            <button
              onClick={() => {
                setIsRegister(!isRegister)
                setError('')
              }}
              className="text-white hover:underline"
            >
              {isRegister ? 'Login' : 'Register'}
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
