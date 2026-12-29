export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 20;
export const DEFAULT_ROUNDS = 3;
export const ROUND_OPTIONS = [3, 5, 7] as const;

export type RoundsValidationError = "empty" | "not_integer" | "out_of_range";

export type RoundsParseResult =
  | { ok: true; value: number }
  | { ok: false; error: RoundsValidationError };

const WHOLE_DECIMAL_PATTERN = /^\d+$/;

export function parseCustomRounds(input: string): RoundsParseResult {
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: "empty" };
  }

  if (!WHOLE_DECIMAL_PATTERN.test(trimmed)) {
    return { ok: false, error: "not_integer" };
  }

  const value = Number(trimmed);
  if (
    !Number.isSafeInteger(value) ||
    value < MIN_ROUNDS ||
    value > MAX_ROUNDS
  ) {
    return { ok: false, error: "out_of_range" };
  }

  return { ok: true, value };
}

export function getRoundsErrorMessage(error: RoundsValidationError): string {
  switch (error) {
    case "empty":
      return `请输入 ${MIN_ROUNDS}-${MAX_ROUNDS} 之间的整数轮数`;
    case "not_integer":
      return `请输入 ${MIN_ROUNDS}-${MAX_ROUNDS} 之间的整数（仅支持纯数字）`;
    case "out_of_range":
      return `迭代轮数必须在 ${MIN_ROUNDS}-${MAX_ROUNDS} 之间`;
  }
}
