import { Link } from 'react-router-dom'
import FactRows from './FactRows'

/** What we help with, each with the page where it starts. */
export default function ServiceRows({ services }) {
  return (
    <FactRows rows={services.map(({ icon, title, text, link }) => ({
      term: <><i className={`fas ${icon} text-sm text-link w-5 mr-2`} />{title}</>,
      text: <>{text}{link && <>{' '}<Link to={link.to} aria-label={`${link.label}: ${title}`} className="link tap">{link.label}</Link></>}</>,
    }))} />
  )
}
