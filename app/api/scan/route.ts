import { NextRequest, NextResponse } from "next/server"
import {
  parsePackageJson,
  parseRequirementsTxt,
  parseGoMod,
  parseCargoToml,
  queryOsv,
  type ScannedDep,
  type ScanResult,
} from "@/lib/scan"

const GH_HEADERS: HeadersInit = {
  Accept: "application/vnd.github+json",
  "User-Agent": "SecureCheck/1.0",
}

async function fetchGithubFile(
  owner: string,
  repo: string,
  path: string
): Promise<string | null> {
  const res = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/contents/${path}`,
    { headers: GH_HEADERS, next: { revalidate: 0 } }
  )
  if (!res.ok) return null
  const data = await res.json()
  if (typeof data.content !== "string") return null
  return Buffer.from(data.content.replace(/\n/g, ""), "base64").toString("utf-8")
}

function parseGithubUrl(url: string): { owner: string; repo: string } | null {
  const m = url.match(/github\.com\/([^/]+)\/([^/?#]+)/)
  if (!m) return null
  return { owner: m[1], repo: m[2].replace(/\.git$/, "") }
}

const DEPENDENCY_FILES: {
  path: string
  parser: (content: string) => ScannedDep[]
}[] = [
  { path: "package.json", parser: parsePackageJson },
  { path: "requirements.txt", parser: parseRequirementsTxt },
  { path: "go.mod", parser: parseGoMod },
  { path: "Cargo.toml", parser: parseCargoToml },
]

export async function POST(req: NextRequest) {
  const { url } = await req.json()
  const parsed = parseGithubUrl(url)
  if (!parsed) {
    return NextResponse.json({ error: "Invalid GitHub URL" }, { status: 400 })
  }
  const { owner, repo } = parsed

  // Fetch all dependency files in parallel
  const results = await Promise.all(
    DEPENDENCY_FILES.map(async ({ path, parser }) => {
      const content = await fetchGithubFile(owner, repo, path)
      if (!content) return { path, deps: [] as ScannedDep[] }
      return { path, deps: parser(content) }
    })
  )

  const detectedFiles = results
    .filter((r) => r.deps.length > 0)
    .map((r) => r.path)

  const allDeps = results.flatMap((r) => r.deps)

  if (allDeps.length === 0) {
    const scanResult: ScanResult = {
      repo: `${owner}/${repo}`,
      detectedFiles: [],
      totalDeps: 0,
      vulns: [],
    }
    return NextResponse.json(scanResult)
  }

  const vulns = await queryOsv(allDeps)

  const scanResult: ScanResult = {
    repo: `${owner}/${repo}`,
    detectedFiles,
    totalDeps: allDeps.length,
    vulns,
  }

  return NextResponse.json(scanResult)
}
