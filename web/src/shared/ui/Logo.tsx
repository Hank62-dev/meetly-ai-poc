import { Link } from 'react-router'

export function Logo() {
  return (
    <Link to="/" className="logo">
      <img src="/meetly-logo.png" alt="" width={32} height={25} />
      <span>Meetly</span>
    </Link>
  )
}
