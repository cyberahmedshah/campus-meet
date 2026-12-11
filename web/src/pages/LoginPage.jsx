import { useState } from 'react'
import AuthLayout from '../components/AuthLayout'
import TextField from '../components/TextField'
import { ArrowIcon } from '../components/icons'

export default function LoginPage({ onSignUp }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    const next = {}
    if (username.trim().length < 3) next.username = 'Enter your username.'
    if (!password) next.password = 'Enter your password.'
    setErrors(next)

    if (next.username || next.password) {
      setStatus('')
      document.getElementById(next.username ? 'username' : 'password')?.focus()
      return
    }

    // TODO: call the Flask API here (POST /api/login) once the backend exists
    setStatus('Looks good. The backend isn’t connected yet.')
  }

  return (
    <AuthLayout
      topRight={
        <>
          No account?{' '}
          <button type="button" className="link" onClick={onSignUp}>Sign up</button>
        </>
      }
    >
      <section className="view">
        <h2>Welcome back</h2>
        <p className="sub">Log in with your Campus Circle username and password.</p>

        <form onSubmit={handleSubmit} noValidate>
          <TextField
            id="username"
            label="Username"
            placeholder="your_username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            error={errors.username}
            onChange={(e) => {
              setUsername(e.target.value)
              setErrors((x) => ({ ...x, username: '' }))
            }}
          />
          <TextField
            id="password"
            label="Password"
            type="password"
            placeholder="Your password"
            autoComplete="current-password"
            value={password}
            error={errors.password}
            side={<a className="link" href="#forgot">Forgot password?</a>}
            onChange={(e) => {
              setPassword(e.target.value)
              setErrors((x) => ({ ...x, password: '' }))
            }}
          />

          <p className="status" role="status">{status}</p>
          <button className="btn" type="submit">Log in <ArrowIcon /></button>
        </form>

        <p className="alt">
          New to Campus Circle?{' '}
          <button type="button" className="link" onClick={onSignUp}>Create an account</button>
        </p>
      </section>
    </AuthLayout>
  )
}
