import '../styles/auth.css'
import { ShieldIcon } from './icons'

export default function AuthLayout({ topRight, showNote = true, children }) {
  return (
    <div className="shell">
      <section className="brand" aria-label="Campus Circle">
        <div className="logo"><span className="mark" />campus circle</div>
        <div>
          <h1 className="hero">
            Your campus,<br />your{' '}
            <em>
              circle
              <svg viewBox="0 0 200 90" preserveAspectRatio="none" aria-hidden="true">
                <path d="M30 14C70 -2 168 4 188 38C204 70 120 90 62 80C14 72 -6 40 22 20C34 12 52 8 70 6" />
              </svg>
            </em>.
          </h1>
          <p className="pitch">
            Societies, official events and spur-of-the-moment meetups, all with people who actually go to your university.
          </p>
        </div>
        <ul className="index">
          <li><b>01</b>Societies</li>
          <li><b>02</b>Events</li>
          <li><b>03</b>Meetups</li>
        </ul>
      </section>

      <main className="panel">
        <div className="top">{topRight}</div>
        <div className="stage">
          {children}
          {showNote && (
            <p className="verify">
              <ShieldIcon />
              <span>
                Campus Circle is for verified students only. After you sign up, we’ll ask for your student card. Nothing is verified until then.
              </span>
            </p>
          )}
        </div>
      </main>
    </div>
  )
}
