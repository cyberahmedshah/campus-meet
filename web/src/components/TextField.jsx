import { useState } from 'react'
import { EyeIcon, EyeOffIcon } from './icons'

export default function TextField({ id, label, type = 'text', error, hint, side, ...inputProps }) {
  const [show, setShow] = useState(false)
  const isPassword = type === 'password'

  return (
    <div className="f">
      <div className="lr">
        <label htmlFor={id}>{label}</label>
        {side}
      </div>
      <div className={`in${error ? ' bad' : ''}`}>
        <input
          id={id}
          type={isPassword && show ? 'text' : type}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-e` : undefined}
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button"
            className="eye"
            aria-label={show ? 'Hide password' : 'Show password'}
            aria-pressed={show}
            onClick={() => setShow((s) => !s)}
          >
            {show ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        )}
      </div>
      {hint && <p className="hint">{hint}</p>}
      {error && <p className="er" id={`${id}-e`} role="alert">{error}</p>}
    </div>
  )
}
