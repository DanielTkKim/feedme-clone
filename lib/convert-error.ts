export type ConvertErrorCode = "invalid" | "internal" | "fetch" | "empty";

export const ERROR_MESSAGES: Record<
  ConvertErrorCode,
  { title: string; description: string }
> = {
  invalid: {
    title: "올바른 URL이 아닙니다",
    description: "http:// 또는 https://로 시작하는 주소를 입력하세요.",
  },
  internal: {
    title: "이 주소는 변환할 수 없습니다",
    description: "localhost나 사내망 같은 내부 주소는 가져오지 않습니다.",
  },
  fetch: {
    title: "페이지를 가져오지 못했습니다",
    description:
      "주소가 맞는지, 로그인이 필요한 페이지는 아닌지 확인한 뒤 다시 시도하세요.",
  },
  empty: {
    title: "본문을 찾지 못했습니다",
    description: "이 페이지에서는 읽을 만한 본문을 추출하지 못했습니다.",
  },
};

export class ConvertError extends Error {
  // detail은 화면에 보이지 않고 서버 로그에만 남는다.
  constructor(
    public readonly code: ConvertErrorCode,
    public readonly detail?: string,
  ) {
    super(detail ? `${code}: ${detail}` : code);
  }
}
