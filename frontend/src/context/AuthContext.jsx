import { createContext, useContext, useEffect, useState } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('sewcrm_user')
    return saved ? JSON.parse(saved) : null
  })
  const [meta, setMeta] = useState({
    pending_approvals_count: 0,
    unread_notifications_count: 0,
  })
  const [loading, setLoading] = useState(true)

  const fetchMe = async () => {
    const token = localStorage.getItem('sewcrm_token')
    if (!token) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const { data } = await api.get('/me')
      setUser(data.user)
      setMeta(data.meta || { pending_approvals_count: 0, unread_notifications_count: 0 })
      localStorage.setItem('sewcrm_user', JSON.stringify(data.user))
    } catch {
      localStorage.removeItem('sewcrm_token')
      localStorage.removeItem('sewcrm_user')
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMe()
  }, [])

  const login = async (email, password) => {
    const { data } = await api.post('/login', { email, password })
    localStorage.setItem('sewcrm_token', data.token)
    localStorage.setItem('sewcrm_user', JSON.stringify(data.user))
    setUser(data.user)
    await fetchMe()
    return data.user
  }

  const logout = async () => {
    try {
      await api.post('/logout')
    } catch {
      // ignore network error on logout
    } finally {
      localStorage.removeItem('sewcrm_token')
      localStorage.removeItem('sewcrm_user')
      setUser(null)
    }
  }

  const hasRole = (roles) => {
    if (!user?.roles) return false
    const list = Array.isArray(roles) ? roles : [roles]
    return user.roles.some((r) => list.includes(r))
  }

  return (
    <AuthContext.Provider value={{ user, meta, loading, login, logout, hasRole, refreshMe: fetchMe }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth phải được dùng bên trong AuthProvider')
  return ctx
}
