import { cn } from "@/lib/utils";

describe("cn()", () => {
  it("단일 클래스를 반환한다", () => {
    expect(cn("foo")).toBe("foo");
  });

  it("여러 클래스를 공백으로 합친다", () => {
    expect(cn("foo", "bar")).toBe("foo bar");
  });

  it("falsy 값을 무시한다", () => {
    expect(cn("foo", false, undefined, null, "bar")).toBe("foo bar");
  });

  it("조건부 클래스를 처리한다", () => {
    expect(cn("base", { active: true, disabled: false })).toBe("base active");
  });

  it("Tailwind 충돌 클래스를 마지막 것으로 병합한다", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
  });
});
