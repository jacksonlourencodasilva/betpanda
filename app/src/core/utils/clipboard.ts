/**
 * Writes text to the clipboard, falling back to `execCommand` outside a secure context.
 *
 * @param text - The value to copy. Must be the caller's own value: anything running on the
 * player's page can replace rendered text, and a poisoned clipboard sends funds to an attacker.
 * @returns `true` when the write landed, `false` when nothing was copied, so a caller can
 * withhold its "copied" confirmation rather than claim a success that did not happen.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) {
    return false;
  }

  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      // Logged rather than swallowed so a failed copy is at least visible in the console when
      // supporting a player. Nothing collects it server-side today.
      console.warn("Clipboard write failed; nothing was copied", error);
      return false;
    }
  }

  // Read the player's selection before anything is added to the document, so it can be put back.
  // Cloned because getRangeAt can hand back the live range, which selecting the scratch element mutates.
  const selection = window.getSelection();
  const previousRanges = selection ? Array.from({ length: selection.rangeCount }, (_, i) => selection.getRangeAt(i).cloneRange()) : [];

  const scratch = document.createElement("textarea");
  scratch.value = text;
  scratch.setAttribute("readonly", "");
  scratch.style.position = "fixed";
  scratch.style.opacity = "0";

  try {
    document.body.appendChild(scratch);
    scratch.select();
    return document.execCommand("copy");
  } catch (error) {
    console.warn("Clipboard fallback failed; nothing was copied", error);
    return false;
  } finally {
    // Tolerates never having been attached, so a throwing appendChild cannot orphan the element.
    scratch.remove();
    if (selection) {
      try {
        selection.removeAllRanges();
        previousRanges.forEach((range) => selection.addRange(range));
      } catch {
        // Throwing here would replace the copy's own outcome, turning a successful copy into a rejection.
      }
    }
  }
}
