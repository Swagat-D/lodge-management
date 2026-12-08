export function generateRoomNumbers(input: {
  prefix?: string;
  start: number;
  end: number;
  padTo?: number;
}): string[] {
  const prefix = input.prefix ?? "";
  const padTo = input.padTo ?? 0;
  const numbers: string[] = [];
  for (let n = input.start; n <= input.end; n += 1) {
    const digits = String(n);
    const padded = padTo > 0 && digits.length < padTo ? digits.padStart(padTo, "0") : digits;
    numbers.push(`${prefix}${padded}`);
  }
  return numbers;
}
