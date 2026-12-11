import { useState } from 'react'
import LoginPage from './pages/LoginPage'
import SignUpPage from './pages/SignUpPage'

export default function App() {
  const [page, setPage] = useState('login')

  const go = (next) => {
    setPage(next)
    window.scrollTo(0, 0)
  }

  return page === 'signup'
    ? <SignUpPage onLogin={() => go('login')} />
    : <LoginPage onSignUp={() => go('signup')} />
}
