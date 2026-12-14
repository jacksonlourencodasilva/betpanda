import { useEffect, useState } from "react";

export const ColorPromotionText = (text: string | undefined, refElement: HTMLDivElement | null, colorClass: string) => {
  const [, setRender] = useState(false);
  useEffect(() => {
    // Force one post-mount re-render so refElement (a ref's .current) is populated:
    // it is null on the first render and only becomes the DOM node after commit.
    setRender(true);
    const beginColorLetter = text && text.replace("*", `<span class=${colorClass}>`);
    const finishColorLetter = beginColorLetter && beginColorLetter.replace("**", `</span>`);
    if (refElement && finishColorLetter) {
      refElement.innerHTML = `${finishColorLetter}`;
    }
    // Re-run on input changes (not just once on mount) so an in-place text update —
    // e.g. the landing CMS stale-while-revalidate swap — is written to the DOM. NS-1949.
  }, [text, refElement, colorClass]);
};
