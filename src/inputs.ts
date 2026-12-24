/** Reads one rating. Only a finite number counts; anything else is NaN, so the method can fill in its neutral value and record that it did. */
export function readNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : NaN;
}

/** A block as key and value pairs; anything that is not a plain object has no fields. */
export function fieldsOf(block: unknown): Record<string, unknown> {
  return block !== null && typeof block === "object" && !Array.isArray(block) ? (block as Record<string, unknown>) : {};
}

/** Names the keys the method does not know, which is where a misspelling ends up. */
export function unknownKeyNotes(block: unknown, known: readonly string[], name: string): string[] {
  const unknown = Object.keys(fieldsOf(block)).filter((k) => !known.includes(k) && !k.startsWith("$") && !k.startsWith("_"));
  return unknown.length === 0 ? [] : [`Unknown ${name} field${unknown.length > 1 ? "s" : ""} ${unknown.map((k) => `"${k}"`).join(", ")} ignored. The known fields are ${known.join(", ")}.`];
}

export function unansweredNote(name: string): string {
  return `The ${name} block has no readable rating, so the method did not run. Write ratings as numbers, such as 0.6 and not the text 0.6 in quotes. A method filled entirely with neutral values would only repeat its starting point.`;
}
