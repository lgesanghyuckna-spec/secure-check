"use client"

import { useState } from "react"
import { RiGithubLine, RiSearchLine } from "@remixicon/react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

const GITHUB_REPO_RE = /^https?:\/\/(www\.)?github\.com\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+(\/)?$/

function validateGithubUrl(url: string): string | null {
  if (!url.trim()) return "GitHub 레포 URL을 입력해 주세요."
  if (!GITHUB_REPO_RE.test(url.trim())) return "유효한 GitHub 레포 URL이 아닙니다. (예: https://github.com/owner/repo)"
  return null
}

export function SecureCheckForm() {
  const [url, setUrl] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const err = validateGithubUrl(url)
    setError(err)
    if (err) return
    setSubmitted(true)
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setUrl(e.target.value)
    if (error) setError(validateGithubUrl(e.target.value))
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
          {submitted ? (
            <div className="text-muted-foreground py-6 text-center text-sm">
              <p className="font-medium text-foreground">스캔 준비 완료</p>
              <p className="mt-1 break-all">{url}</p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => { setSubmitted(false); setUrl(""); setError(null) }}
              >
                다시 입력
              </Button>
            </div>
          ) : (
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
                />
                <FieldError id="github-url-error">{error}</FieldError>
              </Field>
              <Button type="submit" className="mt-4 w-full">
                <RiSearchLine data-icon="inline-start" />
                스캔 시작
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
