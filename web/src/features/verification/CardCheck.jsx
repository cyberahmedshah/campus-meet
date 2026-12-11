import { useEffect, useRef, useState } from 'react'
import { ArrowIcon } from '../../components/icons'

// Later: load the Teachable Machine model from /models/student-card/
// and call onDetected() when it recognises a student card.
export default function CardCheck({ onDetected }) {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [status, setStatus] = useState('Camera is off')

  useEffect(() => {
    const holder = streamRef
    return () => holder.current?.getTracks().forEach((t) => t.stop())
  }, [])

  async function openCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      streamRef.current = stream
      videoRef.current.srcObject = stream
      await videoRef.current.play()
      setStatus('Hold your card inside the frame')
    } catch {
      setStatus('Camera isn’t available. Check your browser permission.')
    }
  }

  return (
    <>
      <div className="cam">
        <video ref={videoRef} playsInline muted />
        <div className="guide" />
        <span className="chip">{status}</span>
      </div>
      <button className="btn" type="button" onClick={openCamera}>Open camera <ArrowIcon /></button>
      {/* TEMPORARY: remove this button when the Teachable Machine model is connected */}
      <p className="alt" style={{ textAlign: 'center' }}>
        <button type="button" className="link" onClick={onDetected}>Temporary: skip card check</button>
      </p>
    </>
  )
}
