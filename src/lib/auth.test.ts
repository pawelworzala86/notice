import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./auth";

describe("password helpers", () => {
  it("generuje unikalne hasła i weryfikuje poprawne hasło", () => {
    const first = hashPassword("correct horse battery staple");
    const second = hashPassword("correct horse battery staple");

    expect(first).not.toBe(second);
    expect(verifyPassword("correct horse battery staple", first)).toBe(true);
    expect(verifyPassword("niepoprawne", first)).toBe(false);
  });

  it("odrzuca niepoprawny format hashy", () => {
    expect(verifyPassword("password", "invalid-format")).toBe(false);
  });
});
