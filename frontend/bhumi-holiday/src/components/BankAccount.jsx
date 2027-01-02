import CopyButton from './CopyButton'

/** One of our accounts, with a copy button for every detail. */
export default function BankAccount({ bank }) {
  const rows = [
    ['Account holder', bank.name],
    ['Account number', bank.account],
    ['IFSC code', bank.ifsc],
    ['Branch', bank.branch],
    ...(bank.upi ? [['UPI ID', bank.upi]] : []),
  ]
  return (
    <div className="border-2 border-ink rounded p-5 sm:p-6">
      <h3 className="head-3">{bank.bank}</h3>
      <p className="help">{bank.type.charAt(0) + bank.type.slice(1).toLowerCase()} account</p>
      <dl className="divide-y divide-line mt-4">
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 items-center py-2">
            <dt className="text-sm text-ink-2">{label}</dt>
            <dd className="text-lg font-semibold break-words col-start-1">{value}</dd>
            <dd className="col-start-2 row-start-1 row-span-2"><CopyButton value={value} label={`Copy ${label}`} /></dd>
          </div>
        ))}
      </dl>
      <p className="help mt-4">
        {bank.upi
          ? 'NEFT, RTGS and IMPS accepted. For UPI, pay to the UPI ID above.'
          : 'NEFT, RTGS and IMPS accepted. For UPI, choose "pay to bank account" and use the account number and IFSC.'}
      </p>
    </div>
  )
}
