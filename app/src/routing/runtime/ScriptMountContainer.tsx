import { SCRIPT_MOUNT_PAGE_TESTID } from "./scriptMountPageTestId";

interface ScriptMountContainerProps {
  elementId: string;
}

/**
 * The element a runtime route's script mounts into, identical for both script formats so the
 * bundle finds its container and QA finds the page the same way whichever format is declared.
 *
 * @param props - elementId: the id the bundle looks up to mount into
 * @returns An empty div for the bundle to fill
 */
export function ScriptMountContainer({ elementId }: ScriptMountContainerProps): JSX.Element {
  return (
    <div
      id={elementId}
      data-testid={SCRIPT_MOUNT_PAGE_TESTID}
    />
  );
}
