import { Link } from 'react-router'

export function NotFound() {
  return (
    <div className="px-4 pt-16 text-center">
      <p className="text-lg font-medium">Nothing here.</p>
      <Link to="/" className="mt-2 inline-block text-sm text-brand">
        Back to Home
      </Link>
    </div>
  )
}
