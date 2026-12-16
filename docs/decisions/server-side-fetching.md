# 서버에서 페이지 가져오기와 변환

## Decisions

- 페이지 가져오기와 변환은 서버에서 합니다. 브라우저는 다른 사이트의 HTML을 직접 읽을 수 없습니다.
- 본문 추출과 Markdown 변환은 `defuddle`(`defuddle/node`)과 `linkedom`으로 합니다. 호스팅 API는 쓰지 않습니다. `jsdom`은 서버 코드에서 쓰지 않고 Vitest 환경으로만 devDependencies에 둡니다.
- 사용자가 넣은 URL이 가리키는 내부 주소(루프백, 사설망, 링크 로컬, 멀티캐스트 등 IPv4/IPv6, IPv4-mapped 포함)와 `localhost`, `.local` 같은 이름은 가져오지 않고 "이 주소는 변환할 수 없습니다" 오류를 보입니다.
- 리디렉션은 자동으로 따라가지 않고 한 단계씩 따라가며 매번 같은 검사를 합니다.
- DNS 결과 검사는 연결에 쓰는 `lookup`에서 합니다. 별도로 먼저 조회하면 DNS rebinding으로 우회됩니다.
- 시간 제한은 10초, 응답 크기 제한은 압축을 푼 뒤 5MB입니다.

## Why

내부 주소를 막지 않으면 서버가 사용자 대신 내부망을 조회하는 통로가 됩니다. 이 차단은 spec에 없던 안전 기본값입니다.

`jsdom` 31은 Vercel 함수에서 `ERR_REQUIRE_ESM`(`html-encoding-sniffer`가 ESM 전용 `@exodus/bytes`를 `require`)으로 불러오지 못해 `/api/convert`가 전부 500이 되었습니다. 로컬 Node 26에서는 재현되지 않습니다. `linkedom`은 순수 JS라 런타임 버전에 기대지 않고, `defuddle` 결과가 `jsdom`과 같았습니다(Wikipedia 본문 34,207자).

## Boundaries

- 변환 API에는 호출 횟수 제한이 없습니다. 로그인 없는 공개 앱이므로 배포 범위를 넓히기 전에 따로 정해야 합니다.
- IPv4-compatible(`::7f00:1`)과 6to4(`2002::/16`) 표기는 차단 목록에 없습니다. 일반 Linux 호스트는 라우팅하지 않아 위험이 낮습니다.
- 자바스크립트로 본문을 그리는 사이트와 봇 차단 사이트는 "본문을 찾지 못했습니다" 또는 가져오기 실패가 됩니다.

## Reconsider when

- `defuddle`의 Node API가 바뀌거나 Next.js 서버에서 import가 깨질 때. 로컬 개발 서버와 `next build` 후 `next start`에서 동작하고, Vercel 배포로 최종 확인합니다.
- 공개 배포로 트래픽이 생길 때(호출 제한).

## Evidence worth preserving

- 리디렉션 차단은 실제 사이트로 확인하지 못했습니다. `httpbin.org`가 리디렉션 요청에 403을 돌려줘서, `https` 모듈을 모의한 단위 테스트로 확인했습니다. DNS rebinding은 공개 도메인 `localtest.me`(127.0.0.1로 풀림)로 실측했습니다.

## Still-rejected alternatives

- 서버에서 `jsdom` 계속 쓰기: Node 버전을 24.15 이상으로 고정해야 하고, 맞는지 배포 전에는 알 수 없습니다.
- 호스팅 변환 API(`defuddle.md/<url>`): 사용자가 라이브러리 사용을 필수로 지정했습니다.
- 브라우저에서 직접 가져오기: CORS 때문에 불가능합니다.
