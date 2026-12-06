// One place for links and nav, so every layout agrees.

/** Prefix an internal path with the deploy base ("/" now; kept so a sub-path deploy still works). */
export function url(path = ""): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "")
  const clean = path.replace(/^\//, "")
  return clean ? `${base}/${clean}` : `${base}/`
}

// Only list pages that exist. Add sections here as they ship.
export const nav = [
  { label: "home", href: url() },
  { label: "blog", href: url("blog/") },
]

export const links = {
  github: "https://github.com/indecisid",
  /** owner/name of this site's repository: the admin portal commits here. */
  repo: "indecisid/indecisid.github.io",
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })
}
