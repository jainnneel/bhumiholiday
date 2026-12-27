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
      <h1 className="text-2xl font-black text-gray-900 dark:text-white mb-4">Profile</h1>
      <dl className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700 max-w-xl">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-6 px-5 py-3 text-sm">
            <dt className="text-gray-600 dark:text-gray-300">{label}</dt>
            <dd className="font-semibold text-gray-900 dark:text-white text-right break-all">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-gray-600 dark:text-gray-300 mt-4">
        Something changed? <Link to="/contact" className="font-semibold text-brand-600 dark:text-brand-400 underline">Tell us</Link> and we correct it.
      </p>
    </>
  )
}
