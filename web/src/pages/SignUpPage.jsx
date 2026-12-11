import { useEffect, useState } from 'react'
import AuthLayout from '../components/AuthLayout'
import TextField from '../components/TextField'
import SelectField from '../components/SelectField'
import OtpInput from '../components/OtpInput'
import CardCheck from '../features/verification/CardCheck'
import { ArrowIcon } from '../components/icons'

const DEPARTMENTS = [
  'Computer Science',
  'Software Engineering',
  'Artificial Intelligence',
  'Electrical Engineering',
  'Business Administration',
  'Psychology',
  'Media Studies',
  'Other',
]

const EMPTY = { name: '', username: '', email: '', password: '', roll: '', department: '' }
const EMPTY_OTP = ['', '', '', '', '', '']

function Header({ step, title, sub }) {
  return (
    <>
      <p className="eyebrow">Sign up · {step} of 4</p>
      <h2>{title}</h2>
      <p className="sub">{sub}</p>
      <div className="steps">
        {[1, 2, 3, 4].map((n) => (
          <i key={n} className={n <= step ? 'on' : ''} />
        ))}
      </div>
    </>
  )
}

export default function SignUpPage({ onLogin }) {
  // 1 details, 2 email code, 3 campus details, 4 card, 5 pending, 6 welcome
  const [step, setStep] = useState(1)
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [otp, setOtp] = useState(EMPTY_OTP)
  const [otpError, setOtpError] = useState('')
  const [seconds, setSeconds] = useState(30)

  useEffect(() => {
    if (step !== 2 || seconds <= 0) return
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [step, seconds])

  const go = (n) => {
    setStep(n)
    window.scrollTo(0, 0)
  }

  const set = (field) => (e) => {
    setValues((v) => ({ ...v, [field]: e.target.value }))
    setErrors((x) => ({ ...x, [field]: '' }))
  }

  // rules: list of [field, error message, is it valid?]
  function check(rules) {
    const next = {}
    for (const [field, message, ok] of rules) {
      if (!ok) next[field] = message
    }
    setErrors(next)
    const first = Object.keys(next)[0]
    if (first) document.getElementById(first)?.focus()
    return !first
  }

  function handleStep1(e) {
    e.preventDefault()
    const v = values
    const ok = check([
      ['name', 'Enter your full name.', v.name.trim().length >= 2],
      ['username', 'Use 3 to 20 letters, numbers, _ or .', /^[a-z0-9_.]{3,20}$/i.test(v.username.trim())],
      ['email', 'Use your university email (it ends in .edu or .edu.xx).', /^[^\s@]+@[^\s@]+\.edu(\.[a-z]{2})?$/i.test(v.email.trim())],
      ['password', 'Use 8+ characters with letters and numbers.', v.password.length >= 8 && /[A-Za-z]/.test(v.password) && /\d/.test(v.password)],
    ])
    if (!ok) return
    // TODO: ask Flask to email a 6-digit code (POST /api/register/start)
    setOtp(EMPTY_OTP)
    setOtpError('')
    setSeconds(30)
    go(2)
  }

  function handleStep2(e) {
    e.preventDefault()
    const code = otp.join('')
    if (!/^\d{6}$/.test(code)) {
      setOtpError('Enter the 6-digit code.')
      document.getElementById(`otp-${otp.findIndex((d) => !d)}`)?.focus()
      return
    }
    // TODO: check the code with Flask (POST /api/register/verify-email). Any 6 digits pass for now.
    go(3)
  }

  function resend() {
    // TODO: ask Flask to send a new code
    setOtp(EMPTY_OTP)
    setOtpError('')
    setSeconds(30)
  }

  function handleStep3(e) {
    e.preventDefault()
    const v = values
    const ok = check([
      ['roll', 'Enter your roll number.', /^[A-Za-z0-9 /-]{3,20}$/.test(v.roll.trim())],
      ['department', 'Choose your department.', !!v.department],
    ])
    if (ok) go(4)
  }

  return (
    <AuthLayout
      showNote={step <= 3}
      topRight={
        step <= 4 && (
          <>
            Have an account?{' '}
            <button type="button" className="link" onClick={onLogin}>Log in</button>
          </>
        )
      }
    >
      {step === 1 && (
        <section className="view" key="step1">
          <Header step={1} title="Create your account" sub="Your username is what other students see." />
          <form onSubmit={handleStep1} noValidate>
            <TextField id="name" label="Full name" placeholder="As on your student card" autoComplete="name" value={values.name} error={errors.name} onChange={set('name')} />
            <TextField id="username" label="Username" placeholder="pick_a_username" autoComplete="username" autoCapitalize="none" spellCheck={false} hint="3 to 20 characters: letters, numbers, _ or ." value={values.username} error={errors.username} onChange={set('username')} />
            <TextField id="email" label="University email" type="email" placeholder="you@university.edu.pk" autoComplete="email" autoCapitalize="none" spellCheck={false} value={values.email} error={errors.email} onChange={set('email')} />
            <TextField id="password" label="Password" type="password" placeholder="At least 8 characters" autoComplete="new-password" hint="Use letters and numbers." value={values.password} error={errors.password} onChange={set('password')} />
            <button className="btn" type="submit">Send me a code <ArrowIcon /></button>
          </form>
          <p className="alt">
            Already a member?{' '}
            <button type="button" className="link" onClick={onLogin}>Log in</button>
          </p>
        </section>
      )}

      {step === 2 && (
        <section className="view" key="step2">
          <Header step={2} title="Check your email" sub={<>We sent a 6-digit code to <b>{values.email}</b>.</>} />
          <form onSubmit={handleStep2} noValidate>
            <OtpInput
              digits={otp}
              error={otpError}
              onChange={(d) => {
                setOtp(d)
                setOtpError('')
              }}
            />
            <button className="btn" type="submit">Verify email <ArrowIcon /></button>
          </form>
          <p className="alt">
            Didn’t get it?{' '}
            <button type="button" className="link" disabled={seconds > 0} onClick={resend}>Resend code</button>
            {seconds > 0 && <> in {seconds}s</>}
          </p>
          <p className="alt">
            Wrong email?{' '}
            <button type="button" className="link" onClick={() => go(1)}>Change it</button>
          </p>
        </section>
      )}

      {step === 3 && (
        <section className="view" key="step3">
          <Header step={3} title="Your campus details" sub="Your roll number stays private and is never shown on your profile." />
          <form onSubmit={handleStep3} noValidate>
            <TextField id="roll" label="Roll number" placeholder="e.g. BSCS-24-043" autoComplete="off" value={values.roll} error={errors.roll} onChange={set('roll')} />
            <SelectField id="department" label="Department" value={values.department} error={errors.department} onChange={set('department')}>
              <option value="">Choose your department</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </SelectField>
            <button className="btn" type="submit">Continue <ArrowIcon /></button>
          </form>
        </section>
      )}

      {step === 4 && (
        <section className="view" key="step4">
          <Header step={4} title="Verify your student card" sub="Hold your card in front of the camera so we can check it." />
          <CardCheck onDetected={() => go(5)} />
        </section>
      )}

      {step === 5 && (
        <section className="view" key="step5">
          <p className="eyebrow">Card received</p>
          <h2>We’re confirming your account</h2>
          <p className="sub">This usually takes 1 to 2 hours. We’ll email <b>{values.email}</b> as soon as it’s done.</p>
          <ul className="list">
            <li><span className="dot">✓</span>Email verified</li>
            <li><span className="dot">✓</span>Student card detected</li>
            <li><span className="dot wait">…</span>Account confirmation, 1 to 2 hours</li>
          </ul>
          {/* TEMPORARY: the backend will activate accounts. Remove this button then. */}
          <button className="btn ghost" type="button" onClick={() => go(6)}>Temporary: simulate activation</button>
        </section>
      )}

      {step === 6 && (
        <section className="view" key="step6">
          <p className="eyebrow">You’re in</p>
          <h2>Welcome to Campus Circle</h2>
          <p className="sub">Your account is activated. Your campus, your circle.</p>
          <button className="btn" type="button" onClick={onLogin}>Enter Campus Circle <ArrowIcon /></button>
        </section>
      )}
    </AuthLayout>
  )
}
