import { useRef } from 'react'

export default function OtpInput({ digits, onChange, error }) {
  const refs = useRef([])

  function setDigit(i, raw) {
    const d = raw.replace(/\D/g, '').slice(-1)
    const next = [...digits]
    next[i] = d
    onChange(next)
    if (d && i < 5) refs.current[i + 1]?.focus()
  }

  function handleKeyDown(i, e) {
    if (e.key === 'Backspace' && !digits[i] && i > 0) refs.current[i - 1]?.focus()
  }

  function handlePaste(e) {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!pasted) return
    e.preventDefault()
    onChange(Array.from({ length: 6 }, (_, i) => pasted[i] || ''))
    refs.current[Math.min(pasted.length, 5)]?.focus()
  }

  return (
    <div className="f">
      <label htmlFor="otp-0">Verification code</label>
      <div className={`otp${error ? ' bad' : ''}`}>
        {digits.map((d, i) => (
          <input
            key={i}
            id={`otp-${i}`}
            ref={(el) => { refs.current[i] = el }}
            inputMode="numeric"
            maxLength={1}
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            aria-label={`Digit ${i + 1}`}
            value={d}
            onChange={(e) => setDigit(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={handlePaste}
          />
        ))}
      </div>
      {error && <p className="er" role="alert">{error}</p>}
    </div>
  )
}
