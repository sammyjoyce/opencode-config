// Blocks variant filenames ("enhanced", "simple", "refactored", "v2", etc.)
//
// Enforce a single source of truth. Update existing files instead of creating alternates.
// Show a visible error that explains the required correction.
//
import path from "node:path";

const BANNED_VARIANT_TOKENS = new Set([
  "enhanced", "enhance",
  "simple", "simplified",
  "refactored", "refactor",
  "optimized", "optimize",
  "alternate", "alternative", "alt",
  "new", "final", "updated", "rewrite",
  "copy", "backup", "bak",
  "temp", "tmp",
  "legacy", "old",
]);

const isVersionToken = (token) => /^v\d+$/.test(token);

const tokenizeBasename = (basename) => {
  const stem = basename.replace(/\.[^.]+$/, "");
  const snake = stem.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();
  return snake.split(/[^a-z0-9]+/).filter(Boolean);
};

const shouldBlockPath = (filePath) => {
  const tokens = tokenizeBasename(path.basename(filePath));
  return tokens.some(
    (token) => BANNED_VARIANT_TOKENS.has(token) || isVersionToken(token),
  );
};

export const SingleSourceOfTruthGuard = async ({ client }) => {
  const reject = async (filePath, via) => {
    const msg =
      `Rejected ${via} for "${filePath}". ` +
      "This project enforces a single source of truth. Update the existing file " +
      "instead of creating a variant, for example, enhanced, simple, or v2. " +
      "Please produce an in-place edit or a patch that updates the original.";
    // Try to show a TUI toast without changing enforcement.
    try {
      await client.tui.showToast({ message: msg, variant: "error" });
    } catch {
      // Throwing below enforces the rejection when a toast is unavailable.
    }
    throw new Error(msg);
  };

  // Parse new-file additions from a unified diff (patch tool)
  const parseNewFilesFromPatch = (patchText) => {
    const out = new Set();
    if (typeof patchText !== "string") return out;

    const lines = patchText.split("\n");
    for (let i = 0; i < lines.length; i++) {
      if (!/^---\s+\/dev\/null$/.test(lines[i])) continue;

      const match = /^\+\+\+\s+b\/(.+)$/.exec(lines[i + 1]);
      if (match) out.add(match[1]);
    }
    return out;
  };

  return {
    "tool.execute.before": async (input, output) => {
      const tool = input?.tool;

      if (tool === "write") {
        const p = output?.args?.filePath ?? output?.args?.path;
        if (typeof p === "string" && shouldBlockPath(p)) {
          await reject(p, "write");
        }
      }

      if (tool === "patch") {
        const patchText = output?.args?.patch ?? output?.args?.content;
        const newFiles = parseNewFilesFromPatch(patchText);
        for (const p of newFiles) {
          if (shouldBlockPath(p)) {
            await reject(p, "patch(add)");
          }
        }
      }

    },
  };
};
