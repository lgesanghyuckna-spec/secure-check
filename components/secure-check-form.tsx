"use client"

import { useState } from "react"
import {
  RiGithubLine,
  RiSearchLine,
  RiLoader4Line,
  RiShieldCheckLine,
  RiAlertLine,
  RiExternalLinkLine,
  RiArrowLeftLine,
} from "@remixicon/react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { ScanResult, Severity } from "@/lib/scan"

const GITHUB_REPO_RE =
  /^https?:\/\/(www\.)?github\.com\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+(\/)?$/

function validateGithubUrl(url: string): string | null {
  if (!url.trim()) return "GitHub 레포 URL을 입력해 주세요."
  if (!GITHUB_REPO_RE.test(url.trim()))
    return "유효한 GitHub 레포 URL이 아닙니다. (예: https://github.com/owner/repo)"
  return null
}

const SEVERITY_STYLE: Record<
  Severity,
  { badge: string; label: string }
> = {
  CRITICAL: { badge: "bg-red-500 text-white border-transparent", label: "CRITICAL" },
  HIGH:     { badge: "bg-orange-500 text-white border-transparent", label: "HIGH" },
  MEDIUM:   { badge: "bg-yellow-500 text-white border-transparent", label: "MEDIUM" },
  LOW:      { badge: "bg-blue-500 text-white border-transparent", label: "LOW" },
  UNKNOWN:  { badge: "bg-muted text-muted-foreground", label: "UNKNOWN" },
}

function SeverityBadge({ severity }: { severity: Severity }) {
  const { badge, label } = SEVERITY_STYLE[severity]
  return (
    <Badge className={badge}>
      {label}
    </Badge>
  )
}

function ScanResultView({
  result,
  onReset,
}: {
  result: ScanResult
  onReset: () => void
}) {
  const counts = (["CRITICAL", "HIGH", "MEDIUM", "LOW"] as Severity[]).map(
    (s) => ({ severity: s, count: result.vulns.filter((v) => v.severity === s).length })
  )
  const hasVulns = result.vulns.length > 0

  return (
    <div className="w-full max-w-2xl space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={onReset}>
          <RiArrowLeftLine />
        </Button>
        <div>
          <h2 className="font-semibold text-sm">{result.repo}</h2>
          <p className="text-muted-foreground text-xs">
            {result.detectedFiles.length > 0
              ? `감지된 파일: ${result.detectedFiles.join(", ")}`
              : "의존성 파일 없음"}{" "}
            · 패키지 {result.totalDeps}개
          </p>
        </div>
      </div>

      {/* Summary */}
      {hasVulns ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <RiAlertLine className="text-destructive size-4" />
              취약점 {result.vulns.length}개 발견
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {counts.filter((c) => c.count > 0).map(({ severity, count }) => (
                <div key={severity} className="flex items-center gap-1.5">
                  <SeverityBadge severity={severity} />
                  <span className="text-xs font-medium">{count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <RiShieldCheckLine className="text-green-500 size-5 shrink-0" />
            <div>
              <p className="text-sm font-medium">취약점 없음</p>
              <p className="text-muted-foreground text-xs">
                스캔한 패키지 {result.totalDeps}개에서 알려진 CVE가 발견되지 않았습니다.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* CVE list */}
      {result.vulns.map((vuln) => (
        <Card key={vuln.id}>
          <CardContent className="py-3 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <SeverityBadge severity={vuln.severity} />
                <span className="font-mono text-xs font-medium">{vuln.id}</span>
                <span className="text-muted-foreground text-xs">
                  in <span className="text-foreground font-medium">{vuln.packageName}</span>
                </span>
              </div>
              <a
                href={vuln.referenceUrl}
                target="_blank"
                rel="noreferrer"
                className="text-muted-foreground hover:text-foreground shrink-0"
              >
                <RiExternalLinkLine className="size-3.5" />
              </a>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">{vuln.summary}</p>
            {vuln.fixedVersions.length > 0 && (
              <p className="text-xs">
                <span className="text-muted-foreground">수정 버전: </span>
                <span className="font-medium text-green-600 dark:text-green-400">
                  {vuln.fixedVersions[0]}
                </span>
              </p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export function SecureCheckForm() {
  const [url, setUrl] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<ScanResult | null>(null)
  const [scanError, setScanError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const err = validateGithubUrl(url)
    setError(err)
    if (err) return

    setLoading(true)
    setScanError(null)
    setResult(null)

    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      })
      if (!res.ok) throw new Error(`스캔 요청 실패 (${res.status})`)
      setResult(await res.json())
    } catch (e) {
      setScanError(e instanceof Error ? e.message : "스캔 중 오류가 발생했습니다.")
    } finally {
      setLoading(false)
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setUrl(e.target.value)
    if (error) setError(validateGithubUrl(e.target.value))
  }

  function handleReset() {
    setResult(null)
    setScanError(null)
    setUrl("")
    setError(null)
  }

  if (result) {
    return (
      <div className="flex min-h-screen justify-center p-6 pt-12">
        <ScanResultView result={result} onReset={handleReset} />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <div className="bg-primary/10 text-primary mx-auto mb-3 flex size-12 items-center justify-center rounded-full">
            <RiGithubLine className="size-6" />
          </div>
          <CardTitle className="text-xl">SecureCheck</CardTitle>
          <CardDescription>
            GitHub 레포 URL을 입력하면 의존성 파일을 자동 감지하고
            CVE 취약점을 스캔합니다.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} noValidate>
            <Field>
              <FieldLabel htmlFor="github-url">GitHub 레포 URL</FieldLabel>
              <Input
                id="github-url"
                type="url"
                placeholder="https://github.com/owner/repo"
                value={url}
                onChange={handleChange}
                aria-invalid={!!error}
                aria-describedby={error ? "github-url-error" : undefined}
                disabled={loading}
              />
              <FieldError id="github-url-error">{error}</FieldError>
            </Field>
            {scanError && (
              <p className="mt-2 text-xs text-destructive">{scanError}</p>
            )}
            <Button type="submit" className="mt-4 w-full" disabled={loading}>
              {loading ? (
                <>
                  <RiLoader4Line className="animate-spin" data-icon="inline-start" />
                  스캔 중...
                </>
              ) : (
                <>
                  <RiSearchLine data-icon="inline-start" />
                  스캔 시작
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
