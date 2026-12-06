// Talks to the GitHub API with the user's own token. Every save is one commit on
// the branch, which then deploys through .github/workflows/deploy.yml.

export interface RepoConfig {
  owner: string
  repo: string
  branch: string
  token: string
  /** Injected in tests. */
  fetch?: typeof fetch
}

export interface RepoFile {
  path: string
  sha: string
  size: number
}

export type Change =
  | { path: string; content: string | Uint8Array }
  /** A file already in the repo, placed at a new path without re-uploading it. */
  | { path: string; sha: string }
  | { path: string; delete: true }

export class GitHubError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

const API = "https://api.github.com"

export function toBase64(bytes: Uint8Array): string {
  let s = ""
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

export function fromBase64(b64: string): Uint8Array {
  const s = atob(b64.replace(/\s/g, ""))
  const out = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i)
  return out
}

export class Repo {
  private cfg: RepoConfig
  private fetch: typeof fetch

  constructor(cfg: RepoConfig) {
    this.cfg = cfg
    this.fetch = cfg.fetch ?? globalThis.fetch.bind(globalThis)
  }

  private async api<T>(
    method: string,
    path: string,
    body?: unknown
  ): Promise<T> {
    const { owner, repo, token } = this.cfg
    const res = await this.fetch(`${API}/repos/${owner}/${repo}${path}`, {
      method,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    })
    if (res.ok) return (await res.json()) as T
    let detail = ""
    try {
      detail = ((await res.json()) as { message?: string }).message ?? ""
    } catch {
      // no JSON body
    }
    const messages: Record<number, string> = {
      401: "GitHub didn't accept the token. It may have expired: make a new one and sign in again.",
      403: "The token isn't allowed to do that. It needs Contents: read and write on this repository.",
      404: "GitHub can't find the repository with this token. Check it has access to this repository.",
    }
    throw new GitHubError(
      messages[res.status] ?? `GitHub said: ${res.status} ${detail}`.trim(),
      res.status
    )
  }

  /** Can this token push to the repository? */
  async canPush(): Promise<boolean> {
    const r = await this.api<{ permissions?: { push?: boolean } }>("GET", "")
    return r.permissions?.push === true
  }

  async head(): Promise<string> {
    const ref = await this.api<{ object: { sha: string } }>(
      "GET",
      `/git/ref/heads/${this.cfg.branch}`
    )
    return ref.object.sha
  }

  /** Every file under `prefix` (e.g. "src/content/blog/") at the given commit. */
  async listFiles(
    prefix: string,
    commit?: string
  ): Promise<{ commit: string; files: RepoFile[] }> {
    commit ??= await this.head()
    const tree = await this.api<{
      tree: { path: string; type: string; sha: string; size?: number }[]
      truncated: boolean
    }>("GET", `/git/trees/${commit}?recursive=1`)
    if (tree.truncated)
      throw new Error("The repository is too big to list in one go.")
    const files = tree.tree
      .filter((e) => e.type === "blob" && e.path.startsWith(prefix))
      .map((e) => ({ path: e.path, sha: e.sha, size: e.size ?? 0 }))
    return { commit, files }
  }

  /** Is commit `older` part of `newer`'s history (or the same commit)? */
  async isAncestor(older: string, newer: string): Promise<boolean> {
    if (older === newer) return true
    const r = await this.api<{ status: string }>(
      "GET",
      `/compare/${older}...${newer}`
    )
    return r.status === "ahead" || r.status === "identical"
  }

  async readBytes(sha: string): Promise<Uint8Array> {
    const blob = await this.api<{ content: string }>("GET", `/git/blobs/${sha}`)
    return fromBase64(blob.content)
  }

  async readText(sha: string): Promise<string> {
    return new TextDecoder().decode(await this.readBytes(sha))
  }

  /**
   * Make one commit with all `changes` on top of `expectedHead`.
   * Fails, changing nothing, if the branch moved since then (someone else pushed).
   */
  async commit(
    message: string,
    changes: Change[],
    expectedHead: string
  ): Promise<string> {
    const head = await this.head()
    if (head !== expectedHead)
      throw new GitHubError(
        "The site changed since this page loaded (a push from somewhere else?). Reload and try again.",
        409
      )
    const base = await this.api<{ tree: { sha: string } }>(
      "GET",
      `/git/commits/${head}`
    )

    const tree = []
    for (const c of changes) {
      if ("delete" in c) {
        tree.push({ path: c.path, mode: "100644", type: "blob", sha: null })
        continue
      }
      if ("sha" in c) {
        tree.push({ path: c.path, mode: "100644", type: "blob", sha: c.sha })
        continue
      }
      const bytes =
        typeof c.content === "string"
          ? new TextEncoder().encode(c.content)
          : c.content
      const blob = await this.api<{ sha: string }>("POST", "/git/blobs", {
        content: toBase64(bytes),
        encoding: "base64",
      })
      tree.push({ path: c.path, mode: "100644", type: "blob", sha: blob.sha })
    }

    const newTree = await this.api<{ sha: string }>("POST", "/git/trees", {
      base_tree: base.tree.sha,
      tree,
    })
    const commit = await this.api<{ sha: string }>("POST", "/git/commits", {
      message,
      tree: newTree.sha,
      parents: [head],
    })
    try {
      await this.api("PATCH", `/git/refs/heads/${this.cfg.branch}`, {
        sha: commit.sha,
        force: false,
      })
    } catch (e) {
      if (e instanceof GitHubError && e.status === 422)
        throw new GitHubError(
          "The site changed while saving (a push from somewhere else?). Nothing was saved. Reload and try again.",
          409
        )
      throw e
    }
    return commit.sha
  }
}
