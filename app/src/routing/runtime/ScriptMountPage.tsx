import { useEffect } from "react";
import type { ComponentType } from "react";
import type { RuntimeRouteEntry } from "./runtimeRouteConfig";
import { ScriptMountContainer } from "./ScriptMountContainer";
import { createScriptMountModuleComponent } from "./ScriptMountModulePage";

// The only surface the page needs from an out-of-repo widget. Everything inside the
// container — markup, styling, its own overlays — belongs to that script.
interface MountableWidget {
  mount?: () => void;
}

function readWidget(variableName: string): MountableWidget | undefined {
  return (window as unknown as Record<string, MountableWidget | undefined>)[variableName];
}

// A configured address may legally contain quotes or brackets, so the document is scanned
// rather than queried through a selector built out of it. Both sides are resolved because
// the DOM answers with an absolute src whichever spelling the configuration used.
function findScriptTag(url: string): HTMLScriptElement | undefined {
  const href = new URL(url, document.baseURI).href;

  return Array.from(document.querySelectorAll<HTMLScriptElement>("script[src]")).find((tag) => tag.src === href);
}

// Named so the load-and-mount lifecycle can be found and read on its own, away from the
// one line of markup it exists to fill.
function useScriptMount(entry: RuntimeRouteEntry): void {
  useEffect(() => {
    let visitEnded = false;
    let mounted = false;

    // mount() is driven on every visit, not only the first: the widget's own mount-watcher
    // disconnects permanently once it first finds its container, and nothing else in the app
    // drives mount — so without this, navigating away and back renders an empty div. A visit
    // already left behind has no container to mount into and its return visit drives mount()
    // itself; the widget exposes no destroy(), so nothing is torn down.
    const mountWidget = (reportMissingGlobal: boolean) => {
      if (mounted) return;

      const widget = readWidget(entry.variableName);

      // Reported before the visitEnded guard: a bundle that runs without defining its global
      // is a deployment fault, and which page happened to be open when it surfaced does not
      // change that. Mounting, below, is the part a departed visit must not do.
      if (!widget) {
        if (reportMissingGlobal) {
          console.error(`[runtime-routes] Route "${entry.path}": the script defined no window.${entry.variableName}, container left empty.`);
        }
        return;
      }
      if (visitEnded) return;
      // The global answers for the bundle having run, so every fault past this point is the
      // widget's own and repeating the load path would not produce a different answer.
      mounted = true;
      if (typeof widget.mount !== "function") {
        console.error(`[runtime-routes] Route "${entry.path}": window.${entry.variableName} exposes no mount(), container left empty.`);
        return;
      }
      try {
        widget.mount();
      } catch (error) {
        console.error(`[runtime-routes] Route "${entry.path}": mount() threw, container left empty.`, error);
      }
    };

    const onAdoptedLoad = () => mountWidget(true);
    // The tag is not removed: another loader owns it, and tearing down something it may still
    // be holding a handler for is not this page's call.
    const onAdoptedError = () => {
      console.error(`[runtime-routes] Route "${entry.path}": failed to load ${entry.scriptUrl}, container left empty.`);
    };
    const existing = findScriptTag(entry.scriptUrl);

    if (existing) {
      // The same bundle is usually also listed in Settings.widgets and injected from there,
      // so adopting whatever tag the document already holds is what keeps one address to one
      // evaluation. That tag may have run or still be in flight: mounting straight away
      // covers the first, its own load event covers the second. addEventListener, never
      // onload — the tag belongs to another loader whose handler has to survive.
      mountWidget(false);

      if (!mounted) {
        // Both events, because a tag still in flight can as easily fail as arrive, and the
        // owning loader's own handling of that is invisible from here.
        //
        // A tag whose load or error already fired, though, is indistinguishable from one
        // still in flight: reading load state off a script element is not possible, and the
        // events do not come again. So an adopted corpse — a tag another loader left behind
        // after a failed request — leaves an empty container and a silent console, on this
        // visit and every later one. Accepted: the alternatives are a timeout, which guesses,
        // or never adopting, which reintroduces the double evaluation adoption exists to
        // prevent. The failure is not unreported in practice, since the loader that injected
        // the tag surfaces its own rejection.
        existing.addEventListener("load", onAdoptedLoad, { once: true });
        existing.addEventListener("error", onAdoptedError, { once: true });
      }
    } else {
      const script = document.createElement("script");

      script.src = entry.scriptUrl;
      script.addEventListener("load", () => mountWidget(true), { once: true });
      script.addEventListener(
        "error",
        () => {
          // This page's own tag goes, so a later visit re-injects rather than adopting a tag it
          // knows is dead. A tag some other loader left behind is beyond that reach, which is
          // why adoption above carries the silent case it does. Reported even once the page has
          // been left, because an address that cannot be fetched is a deployment fault whether
          // or not anyone is looking.
          script.remove();
          console.error(`[runtime-routes] Route "${entry.path}": failed to load ${entry.scriptUrl}, container left empty.`);
        },
        { once: true },
      );
      document.body.appendChild(script);
    }

    // The adopted tag's listeners are deliberately left attached: they are what reports a
    // bundle that ran without defining its global, and that fault does not stop mattering
    // because the visitor moved on. Each is {once:true} over one closure, and a visit that
    // sees neither event leaves one behind — cheaper than the report it would cost.
    return () => {
      visitEnded = true;
    };
    // The entry is fixed when the component is created, so this runs once per visit.
  }, [entry]);
}

/**
 * Builds the route component for a validated entry: the module page for a module script in dev,
 * otherwise the page that loads the script by tag and mounts the global it defines. Props-free by
 * construction, so the result drops straight into a route's `component`.
 *
 * @param entry - A validated runtime route entry
 * @returns The page component for the entry's script format
 */
export function createScriptMountComponent(entry: RuntimeRouteEntry): ComponentType {
  // The DEV guard is repeated here although the validator already drops module entries in
  // production: it is what lets the build fold this branch away and leave the module page
  // out of the shipped bundle.
  if (import.meta.env.DEV && entry.scriptFormat === "module") {
    return createScriptMountModuleComponent(entry);
  }

  function ScriptMountPage(): JSX.Element {
    useScriptMount(entry);

    return <ScriptMountContainer elementId={entry.elementId} />;
  }
  ScriptMountPage.displayName = `ScriptMountPage(${entry.path})`;

  return ScriptMountPage;
}
