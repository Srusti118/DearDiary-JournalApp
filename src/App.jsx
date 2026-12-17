import Header from './components/Header'
import { OfflineBanner } from './components/OfflineBanner'
import './App.css'
import { useEffect, useState } from 'react'
import { ThemeContext } from './ThemeContext'
import { Routes, Route, Navigate } from 'react-router-dom'
import Home from './pages/Home'
import About from './pages/About'
import Login from './components/auth/Login'
import Register from './components/auth/Register'
import { useAuth } from './hooks/useAuth'
import { useNotes } from './hooks/useNotes'

const App = () => {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme')
    return saved || 'light'
  })

  const { user, loading, error: authError, timedOut, retrySession, logout } = useAuth()
  const {
    entries,
    fetchNotes,
    addNote: addEntry,
    updateNote: updateEntry,
    deleteNote: deleteEntry,
    loading: notesLoading,
  } = useNotes()

  // Save theme preference
  useEffect(() => {
    localStorage.setItem('theme', theme)
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  // Fetch notes on mount if logged in
  useEffect(() => {
    if (user) {
      fetchNotes()
    }
  }, [user, fetchNotes])

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" aria-hidden="true" />
        <p>Loading...</p>
      </div>
    )
  }

  const showServerNotice =
    !user && (timedOut || authError) && (typeof navigator === 'undefined' || navigator.onLine)

  return (
    <ThemeContext.Provider value={theme}>
      <div className={`app ${theme}`}>
        <div className="appInner">
          <Header
            onToggleTheme={toggleTheme}
            user={user}
            onLogout={logout}
          />
          <OfflineBanner />
          {showServerNotice && (
            <div className="server-notice" role="status" aria-live="polite">
              <p className="server-notice-text">
                Unable to reach the server right now. It may be waking up or temporarily unavailable.
              </p>
              <button
                type="button"
                className="server-notice-retry"
                onClick={retrySession}
              >
                Retry
              </button>
            </div>
          )}

          <Routes>
            <Route
              path="/"
              element={
                user ? (
                  <Home
                    entries={entries}
                    addEntry={addEntry}
                    updateEntry={updateEntry}
                    deleteEntry={deleteEntry}
                    loading={notesLoading}
                  />
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />
            <Route path="/about" element={<About />} />
            <Route
              path="/login"
              element={!user ? <Login /> : <Navigate to="/" replace />}
            />
            <Route
              path="/register"
              element={!user ? <Register /> : <Navigate to="/" replace />}
            />
          </Routes>
        </div>
      </div>
    </ThemeContext.Provider>
  )
}

export default App
