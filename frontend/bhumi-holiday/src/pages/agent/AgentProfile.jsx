import { Link } from 'react-router-dom'

export default function AgentProfile({ agent }) {
  const rows = [
    ['Agency', agent.agencyName],
    ['Contact person', agent.contactPerson],
    ['Email', agent.email],
    ['Mobile', `+${agent.mobile}`],
    ['City', agent.city],
    ['GST number', agent.gst],
    ['PAN', agent.maskedPan],
  ].filter(([, value]) => value)

  return (
    <>
      <h1 className="head-app mb-5">Profile</h1>
      <dl className="rows max-w-2xl">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-6 py-3">
            <dt className="text-ink-2">{label}</dt>
            <dd className="font-semibold text-right break-words min-w-0">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5">Something changed? <Link to="/contact" className="link">Tell us</Link> and we correct it.</p>
    </>
  )
}
