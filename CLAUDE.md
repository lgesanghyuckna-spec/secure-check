# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start dev server at http://localhost:3000
npm run build    # Production build
npm run lint     # Run ESLint
./node_modules/.bin/jest           # Run tests (Jest 29 + React Testing Library)
./node_modules/.bin/jest --watch   # Watch mode
./node_modules/.bin/jest --coverage  # With coverage report
```

> **주의**: `bun run test` 대신 `./node_modules/.bin/jest`를 직접 사용한다.
> bun snap sandbox 환경에서 jest-runtime 호환성 문제가 있다.

테스트 파일은 `__tests__/` 디렉토리에 위치하며, 파일명 패턴은 `*.test.ts(x)`.

## Architecture

This is a **Next.js 16 App Router** project using **React 19** and **TypeScript**.

### UI Stack
- **shadcn/ui** (style: `radix-mira`) — component library configured via `components.json`
- **Radix UI** (`radix-ui` package) — underlying primitives
- **@base-ui/react** — additional headless UI primitives
- **Tailwind CSS v4** — utility classes; config is CSS-first (no `tailwind.config.js`), all theme tokens defined in `app/globals.css` via `@theme inline`
- **tw-animate-css** — animation utilities imported in `globals.css`
- **@remixicon/react** — icon library (configured as `iconLibrary` in `components.json`)

### Key Patterns

**`cn()` utility** — `lib/utils.ts` exports `cn()` (clsx + tailwind-merge) used throughout for conditional class merging.

**Component structure:**
- `components/ui/` — shadcn UI primitives (Button, Card, Input, etc.), all built with `cva` + `cn()` + Radix slots
- `components/example.tsx` — `ExampleWrapper` and `Example` layout helpers for demo/showcase pages
- `components/component-example.tsx` — demo page component rendered by `app/page.tsx`

**Icon usage** — Icons from `@remixicon/react` use `data-icon="inline-start"` / `data-icon="inline-end"` data attributes on SVGs to control inline spacing via button variant CSS selectors.

**Dark mode** — Toggled via `.dark` class on a parent element. All design tokens are CSS variables in `oklch` color space defined in `:root` and `.dark` blocks in `globals.css`.

**Path alias** — `@/*` maps to the project root (e.g., `@/components/ui/button`).

### Adding shadcn Components

Use the shadcn CLI to add new components:
```bash
npx shadcn add <component-name>
```
Components are placed in `components/ui/` per the aliases in `components.json`.

## Workflow

### TDD
1. 수용 기준을 바탕으로 실패하는 테스트를 먼저 작성한다
2. 테스트를 통과하는 최소한의 코드를 구현한다
3. 테스트가 통과하는 상태를 유지하면서 리팩터링한다

### Commits
Conventional Commits 형식 사용: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`
기능 단위로 커밋하며 하나의 커밋에 여러 기능을 섞지 않는다.

### Plan Mode
- 계획은 최대한 간결하게 작성한다. 문법보다 간결함이 우선이다.
- 모든 계획의 마지막에 미결정 질문 목록을 추가한다.

### 수용 기준 (Acceptance Criteria)
모든 작업에 수용 기준을 반드시 포함한다:
1. 구현이 올바른지 검증할 구체적 테스트/명령을 정의한다
2. 적합성 기준 형식: 구체적 입력과 기대 출력을 명시한다
3. 구현 후: 모든 수용 기준을 실행하고 통과를 확인한다
