export type MergeResult =
  | { ok: true; merged: string }
  | { ok: false; conflicts: number };

/**
 * Line-based three-way merge (diff3). `base` is the last version both sides agreed on;
 * edits from `ours` and `theirs` merge cleanly unless they touch the same lines differently.
 */
export function mergeThreeWay(base: string, ours: string, theirs: string): MergeResult {
  if (ours === theirs) return { ok: true, merged: ours };
  if (ours === base) return { ok: true, merged: theirs };
  if (theirs === base) return { ok: true, merged: ours };

  const baseLines = splitLines(base);
  const oursLines = splitLines(ours);
  const theirsLines = splitLines(theirs);
  const toOurs = matchLines(baseLines, oursLines);
  const toTheirs = matchLines(baseLines, theirsLines);

  const merged: string[] = [];
  let conflicts = 0;
  let b = 0;
  let o = 0;
  let t = 0;
  while (true) {
    // Next base line kept by both sides: everything before it is one changed chunk.
    let sync = b;
    while (sync < baseLines.length && (toOurs[sync] < 0 || toTheirs[sync] < 0)) sync += 1;
    const atEnd = sync >= baseLines.length;
    const oEnd = atEnd ? oursLines.length : toOurs[sync];
    const tEnd = atEnd ? theirsLines.length : toTheirs[sync];
    const baseChunk = baseLines.slice(b, sync);
    const oursChunk = oursLines.slice(o, oEnd);
    const theirsChunk = theirsLines.slice(t, tEnd);
    if (sameLines(oursChunk, baseChunk)) merged.push(...theirsChunk);
    else if (sameLines(theirsChunk, baseChunk) || sameLines(oursChunk, theirsChunk)) merged.push(...oursChunk);
    else {
      const lineByLine = mergeReplacedLines(baseChunk, oursChunk, theirsChunk);
      if (lineByLine) merged.push(...lineByLine);
      else conflicts += 1;
    }
    if (atEnd) break;
    merged.push(baseLines[sync]);
    b = sync + 1;
    o = oEnd + 1;
    t = tEnd + 1;
  }
  return conflicts ? { ok: false, conflicts } : { ok: true, merged: merged.join("\n") };
}

/**
 * Both sides only rewrote lines in place (no lines added or removed), e.g. one fixed line 3 and the
 * other line 4. Plain diff3 treats adjacent edits as one conflict; merge them line by line instead.
 */
function mergeReplacedLines(base: string[], ours: string[], theirs: string[]): string[] | null {
  if (ours.length !== base.length || theirs.length !== base.length) return null;
  const merged: string[] = [];
  for (let index = 0; index < base.length; index += 1) {
    if (ours[index] === base[index] || ours[index] === theirs[index]) merged.push(theirs[index]);
    else if (theirs[index] === base[index]) merged.push(ours[index]);
    else return null;
  }
  return merged;
}

function splitLines(text: string) {
  return text.split("\r\n").join("\n").split("\n");
}

function sameLines(a: string[], b: string[]) {
  return a.length === b.length && a.every((line, index) => line === b[index]);
}

/** For each line of `a`, the index of its partner in a longest common subsequence with `b`, or -1. */
function matchLines(a: string[], b: string[]): number[] {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const lengths = new Uint32Array(rows * cols);
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      lengths[i * cols + j] = a[i] === b[j]
        ? lengths[(i + 1) * cols + j + 1] + 1
        : Math.max(lengths[(i + 1) * cols + j], lengths[i * cols + j + 1]);
    }
  }
  const matches = new Array<number>(a.length).fill(-1);
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { matches[i] = j; i += 1; j += 1; }
    else if (lengths[(i + 1) * cols + j] >= lengths[i * cols + j + 1]) i += 1;
    else j += 1;
  }
  return matches;
}
