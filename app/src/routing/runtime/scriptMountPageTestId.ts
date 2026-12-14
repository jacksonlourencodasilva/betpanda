// A fixed anchor for the e2e suite, which cannot select on elementId: that id is the
// widget's own mount target and is configured per deployment. ScriptMountContainer renders
// it for both script formats, so a module route is found by the same selector as a script route.
export const SCRIPT_MOUNT_PAGE_TESTID = "script-mount-page";
