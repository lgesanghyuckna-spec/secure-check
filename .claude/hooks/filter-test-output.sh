#!/bin/bash
# PreToolUse hook: Bash 명령 실행 전 테스트 출력 필터링
# stdin으로 tool_input JSON을 받아 처리
# exit 0 → 허용, exit non-zero → 차단

input=$(cat)
command=$(echo "$input" | jq -r '.tool_input.command // empty' 2>/dev/null)

# 테스트 명령인지 확인
if echo "$command" | grep -qE '(bun test|npm test|npm run test|jest|vitest|playwright)'; then
  # 테스트 명령 감지 시 출력 라인 수 제한 안내
  echo '{"decision": "allow"}'
  exit 0
fi

exit 0
