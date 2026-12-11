export default function SelectField({ id, label, error, children, ...selectProps }) {
  return (
    <div className="f">
      <div className="lr">
        <label htmlFor={id}>{label}</label>
      </div>
      <div className={`in${error ? ' bad' : ''}`}>
        <select
          id={id}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-e` : undefined}
          {...selectProps}
        >
          {children}
        </select>
      </div>
      {error && <p className="er" id={`${id}-e`} role="alert">{error}</p>}
    </div>
  )
}
