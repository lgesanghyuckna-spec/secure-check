export type Ecosystem = "npm" | "PyPI" | "Go" | "crates.io" | "Maven"

export interface ScannedDep {
  name: string
  version: string
  ecosystem: Ecosystem
}

export type Severity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "UNKNOWN"

export interface Vuln {
  id: string
  summary: string
  severity: Severity
  cvss: number | null
  fixedVersions: string[]
  packageName: string
  referenceUrl: string
}

export interface ScanResult {
  repo: string
  detectedFiles: string[]
  totalDeps: number
  vulns: Vuln[]
}

// ── Dependency file parsers ──────────────────────────────────────────────────

export function parsePackageJson(content: string): ScannedDep[] {
  try {
    const pkg = JSON.parse(content)
    const merged = { ...pkg.dependencies, ...pkg.devDependencies }
    return Object.entries(merged).map(([name, ver]) => ({
      name,
      version: String(ver).replace(/^[\^~>=<*]/, "") || "0.0.0",
      ecosystem: "npm",
    }))
  } catch {
    return []
  }
}

export function parseRequirementsTxt(content: string): ScannedDep[] {
  return content
    .split("\n")
    .map((l) => l.trim().split("#")[0].trim())
    .filter(Boolean)
    .flatMap((line) => {
      const m = line.match(/^([A-Za-z0-9_.-]+)[=><~!]+([^\s;,]+)/)
      if (!m) return []
      return [{ name: m[1], version: m[2], ecosystem: "PyPI" as Ecosystem }]
    })
}

export function parseGoMod(content: string): ScannedDep[] {
  return content
    .split("\n")
    .flatMap((line) => {
      const m = line.trim().match(/^([^\s]+)\s+v([^\s]+)/)
      if (!m) return []
      return [{ name: m[1], version: m[2], ecosystem: "Go" as Ecosystem }]
    })
}

export function parseCargoToml(content: string): ScannedDep[] {
  const deps: ScannedDep[] = []
  let inDeps = false
  for (const raw of content.split("\n")) {
    const line = raw.trim()
    if (line.startsWith("[")) {
      inDeps = line === "[dependencies]" || line === "[dev-dependencies]"
      continue
    }
    if (!inDeps) continue
    const m = line.match(/^([a-zA-Z0-9_-]+)\s*=\s*"([^"]+)"/)
    if (m) deps.push({ name: m[1], version: m[2], ecosystem: "crates.io" })
  }
  return deps
}

// ── OSV.dev ──────────────────────────────────────────────────────────────────

interface OsvVuln {
  id: string
  summary?: string
  details?: string
  severity?: { type: string; score: string }[]
  affected?: {
    package?: { name: string }
    ranges?: { type: string; events?: { fixed?: string }[] }[]
  }[]
  references?: { url: string }[]
  database_specific?: { severity?: string }
}

function extractCvss(vuln: OsvVuln): number | null {
  for (const s of vuln.severity ?? []) {
    if (s.type === "CVSS_V3") {
      const base = parseFloat(s.score.split("/")[0].replace(/.*AV:.*\//, ""))
      if (!isNaN(base)) return base
      // fallback: parse CVSS:3.x/AV:... score string
    }
  }
  return null
}

function classifySeverity(vuln: OsvVuln): Severity {
  const dbSev = vuln.database_specific?.severity?.toUpperCase()
  if (dbSev === "CRITICAL") return "CRITICAL"
  if (dbSev === "HIGH") return "HIGH"
  if (dbSev === "MODERATE" || dbSev === "MEDIUM") return "MEDIUM"
  if (dbSev === "LOW") return "LOW"
  return "UNKNOWN"
}

function extractFixed(vuln: OsvVuln, pkgName: string): string[] {
  const versions: string[] = []
  for (const aff of vuln.affected ?? []) {
    if (aff.package?.name.toLowerCase() !== pkgName.toLowerCase()) continue
    for (const range of aff.ranges ?? []) {
      for (const ev of range.events ?? []) {
        if (ev.fixed) versions.push(ev.fixed)
      }
    }
  }
  return [...new Set(versions)]
}

export async function queryOsv(deps: ScannedDep[]): Promise<Vuln[]> {
  if (deps.length === 0) return []

  const BATCH = 100
  const allVulns: Vuln[] = []

  for (let i = 0; i < deps.length; i += BATCH) {
    const slice = deps.slice(i, i + BATCH)
    const res = await fetch("https://api.osv.dev/v1/querybatch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        queries: slice.map((d) => ({
          package: { name: d.name, ecosystem: d.ecosystem },
          version: d.version,
        })),
      }),
    })
    if (!res.ok) continue

    const data = (await res.json()) as { results: { vulns?: OsvVuln[] }[] }
    data.results.forEach((result, idx) => {
      for (const v of result.vulns ?? []) {
        allVulns.push({
          id: v.id,
          summary: v.summary ?? v.details?.slice(0, 120) ?? "No description",
          severity: classifySeverity(v),
          cvss: extractCvss(v),
          fixedVersions: extractFixed(v, slice[idx].name),
          packageName: slice[idx].name,
          referenceUrl:
            v.references?.[0]?.url ??
            `https://osv.dev/vulnerability/${v.id}`,
        })
      }
    })
  }

  const SEVERITY_ORDER: Record<Severity, number> = {
    CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3, UNKNOWN: 4,
  }
  return allVulns.sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]
  )
}
