import { matchPath } from "react-router";
import type { RouteProps } from "react-router";
import type { SettingsWithSite } from "../../settings/SettingsService";
import { EXTERNAL_WIDGET_PATHS } from "../externalWidgetPaths";
import { STANDALONE_ROUTE_PATHS } from "../standaloneRoutePaths";
import { createScriptMountComponent } from "./ScriptMountPage";
import type { RuntimeRouteEntry } from "./runtimeRouteConfig";

// Structurally matches App.tsx's MenuLayoutRoute so the merged array passes through
// unchanged. Declared here rather than reusing the compile-time seam's equivalent so the
// two lanes carry no dependency on each other: that seam is postponed and may be deleted,
// and this lane has to survive it either way.
export interface RuntimeMergeableRoute {
  path: string | string[];
  component: RouteProps["component"];
  enabled?: (settings: SettingsWithSite | undefined) => boolean;
}

function flattenPaths(routes: RuntimeMergeableRoute[]): string[] {
  return routes.flatMap((route) => (Array.isArray(route.path) ? route.path : [route.path]));
}

// Both directions, because either one is a silent bug: a pattern the app already owns
// swallows the configured address, and a configured pattern loose enough to match an app
// address swallows that instead. A pattern string is used as the probe URL, which holds
// while every declared pattern opens with a literal segment.
function patternsOverlap(one: string, other: string): boolean {
  return matchPath(one, { path: other, exact: true }) !== null || matchPath(other, { path: one, exact: true }) !== null;
}

// Zero-or-more segments under path-to-regexp v1, the spelling EXTERNAL_WIDGET_PATHS already uses.
// Under the `exact` every route in the inner <Switch> is rendered with, it reaches the base, the
// base with a trailing slash and every depth below it, and stays on segment boundaries — the
// sibling address "/exclusive-lobbyfoo" is not swallowed by a "/exclusive-lobby" subtree.
function toSubtreePattern(base: string): string {
  return `${base}/:rest*`;
}

// Concrete addresses one to five segments below a base. Five reaches the longest pattern the app
// declares — "/casino/page/:pageId/:pageName/:tabId?/:tabName?", six segments — from the shallowest
// base a single segment can make. Exported because that reach is a claim about the route table and
// not about this file: routing/__tests__/menuLayoutRuntimeRoutes.test.ts holds the table to it, and
// a pattern declared deeper needs a probe added here.
export const SUBTREE_RANGE_PROBES: string[] = ["/x", "/x/x", "/x/x/x", "/x/x/x/x", "/x/x/x/x/x"];

// A base is validated into a concrete literal, so it can stand in for a URL; a pattern cannot. Read
// the other way round — the derived "/base/:rest*" used as the URL — matchPath consumes the literal
// text ":rest*" as one ordinary segment value, so "/base/:rest*" against "/base/:id" matches with
// id=":rest*", and every param route the app declares one segment below the base is handed over.
//
// Three questions, because a base can sit at, above or below a pattern it must not shadow: whether
// a claimed pattern lies inside the base's range at any depth (its text opens with the base),
// whether a claimed pattern is loose enough to answer the base itself, and whether a claimed
// pattern answers a concrete address inside the range. Only the third sees a base standing where a
// required param does — "/casino/live" against "/casino/:tabId/:tabName" is invisible to the other
// two, and the subtree derived from it would swallow "/casino/live/blackjack".
//
// That third probe is bounded, by its depth and by its segments being synthesised — but the bound
// only bites on a pattern the first question is blind to, one carrying a param at or above the
// base's depth, because a pattern whose text opens with the base is caught there however deep it
// runs. Given that, three shapes escape independently. Two of them are the same failure in
// different costumes, because a synthesised "x" satisfies a param the pattern narrows no better
// than it matches a literal: one holding a literal below that param ("/casino/:tabId/search"), and
// one holding a regex-constrained param there ("/casino/:tabId/:gameId(\d+)"). The third runs
// deeper than the probes reach whatever it is made of — "/casino/:tabId/:a/:b/:c/:d/:e/:f" escapes
// a "/casino/live" base carrying nothing unguessable at all. The app declares none of the three;
// all being properties of the route table rather than of this guard, all are asserted in
// routing/__tests__/menuLayoutRuntimeRoutes.test.ts instead of only claimed here. Two configured
// entries can stand in the first shape between themselves, where the nested one is accepted and
// then shadowed with no report — pinned as known behaviour in this module's suite.
//
// Deliberately separate from patternsOverlap: that one answers a different question — whether two
// single addresses are the same address — for callers that must keep the semantics they have.
function subtreeCollides(base: string, claimedPattern: string): boolean {
  return (
    matchPath(claimedPattern, { path: base, exact: false }) !== null ||
    matchPath(base, { path: claimedPattern, exact: true }) !== null ||
    SUBTREE_RANGE_PROBES.some((probe) => matchPath(base + probe, { path: claimedPattern, exact: true }) !== null)
  );
}

// The built-in bases an override-subtree is permitted to claim. The kind alone is not permission:
// winning a built-in collision removes routes from the table, so an unconstrained opt-in would let
// one config typo ("/" or a mistyped base) unroute a core surface. Membership here is the guard —
// a base off this list is dropped and reported like any other collision.
export const OVERRIDABLE_BUILTIN_BASES: string[] = ["/casino"];

// Whether a route pattern lives at or below a base. Every built-in pattern opens with a literal
// segment, so a string test is exact for them and needs none of matchPath's pattern semantics; the
// trailing "/" stops "/casino" from swallowing the sibling literal "/casinoclub".
function isUnderBase(pattern: string, base: string): boolean {
  return pattern === base || pattern.startsWith(`${base}/`);
}

// A route carries one path or an array of them, and an override-subtree may only take a route whole:
// removing some of a multi-pattern route's addresses would strand its siblings on the old component,
// the same hazard the override kind refuses a multi-pattern target for. "some" is that unclean case.
function routeCoverage(route: RuntimeMergeableRoute, base: string): "all" | "some" | "none" {
  const patterns = Array.isArray(route.path) ? route.path : [route.path];
  const under = patterns.filter((pattern) => isUnderBase(pattern, base)).length;

  if (under === 0) {
    return "none";
  }
  return under === patterns.length ? "all" : "some";
}

// Removes every app route sitting wholly under an allowlisted base and hands that base to the
// operator widget, returning the reduced table, the widget routes to prepend, and the bases taken.
// Run before the additive passes so the widget's own "/base/:rest*" pattern can be added without the
// collision guard reporting it against the built-ins it just superseded — which is also why the
// caller rebuilds claimed from the returned effectiveRoutes and seeds the taken bases into it.
function takeOverridableBuiltins(
  routes: RuntimeMergeableRoute[],
  entries: RuntimeRouteEntry[],
): { effectiveRoutes: RuntimeMergeableRoute[]; overrideAdditions: RuntimeMergeableRoute[]; overriddenBases: string[] } {
  let effectiveRoutes = routes;
  const overrideAdditions: RuntimeMergeableRoute[] = [];
  const overriddenBases: string[] = [];

  entries
    .filter((entry) => entry.kind === "override-subtree")
    .forEach((entry) => {
      if (!OVERRIDABLE_BUILTIN_BASES.includes(entry.path)) {
        console.error(
          `[runtime-routes] Route override-subtree "${entry.path}" is not an overridable built-in, entry dropped — only ${OVERRIDABLE_BUILTIN_BASES.join(", ")} may be overridden.`,
        );
        return;
      }

      if (overriddenBases.includes(entry.path)) {
        console.error(`[runtime-routes] Route override-subtree "${entry.path}" is declared twice, later entry dropped — one would silently shadow the other.`);
        return;
      }

      // A route straddling the base — some addresses under it, some outside — cannot be taken
      // without either stranding the outside siblings or removing addresses the operator did not
      // claim, so the whole override is refused rather than applied half-way.
      const straddling = effectiveRoutes.find((route) => routeCoverage(route, entry.path) === "some");

      if (straddling) {
        console.error(
          `[runtime-routes] Route override-subtree "${entry.path}" would split "${flattenPaths([straddling]).join(", ")}", entry dropped — a route reaching outside the base cannot be taken whole.`,
        );
        return;
      }

      effectiveRoutes = effectiveRoutes.filter((route) => routeCoverage(route, entry.path) !== "all");
      overriddenBases.push(entry.path);
      overrideAdditions.push({ path: toSubtreePattern(entry.path), component: createScriptMountComponent(entry) });
    });

  return { effectiveRoutes, overrideAdditions, overriddenBases };
}

// Configured routes go ahead of the app's own entries; the inner <Switch> is first-match-wins, so
// a configured declaration wins over an app route it could not prove disjoint.
//
// Returning the input array identically when nothing is configured is the contract every
// container that sets no route variable rests on — the same contract the unpinned
// compile-time build has: no declaration, no new route table.
//
// A bad entry is dropped rather than thrown on: the declaration arrives from container
// config at runtime, and a throw would blank the app for every address rather than only
// the misconfigured one.
export function applyRuntimeRoutes(routes: RuntimeMergeableRoute[], entries: RuntimeRouteEntry[]): RuntimeMergeableRoute[] {
  if (entries.length === 0) {
    return routes;
  }

  // The override-subtree pass runs first and alone removes built-ins, so the table the additive
  // passes below see (effectiveRoutes) is the one the superseded built-ins have already left.
  const { effectiveRoutes, overrideAdditions, overriddenBases } = takeOverridableBuiltins(routes, entries);

  // Widget addresses are declared by no route but are still taken: they enter the layout
  // to be drawn into by an out-of-repo script, so an addition matching one would render a
  // component over the widget.
  //
  // The outer <Switch>'s own addresses are taken for a stronger reason still: they are matched
  // before the gate that wraps this table is ever consulted, so a declaration on one of them never
  // renders — and yet, unlisted, it is accepted and then half-alive, because the app answers only
  // the depths it spells out and the declaration is left holding whatever is below them.
  //
  // Claimed is built from effectiveRoutes, not routes: the superseded built-ins are gone, and an
  // overridden base joins the claim through its derived pattern so a later subtree or addition
  // nesting into it is still caught.
  const claimed = [...flattenPaths(effectiveRoutes), ...EXTERNAL_WIDGET_PATHS, ...STANDALONE_ROUTE_PATHS, ...overriddenBases.map(toSubtreePattern)];
  const additions: RuntimeMergeableRoute[] = [];
  const overrideComponents = new Map<string, NonNullable<RouteProps["component"]>>();
  const subtreeBases: string[] = [...overriddenBases];

  // Subtrees are settled before anything flat so that declaration order cannot decide whether an
  // operator keeps their lobby: in one pass, whichever of a subtree and a claim inside it came
  // second is the one dropped, and losing the subtree 404s every address it exists to answer. The
  // nested claim is the one that can be given up — it asks for a single address inside a range the
  // subtree already covers. Two subtrees that nest are operator error whichever survives, so
  // between themselves the first declared wins.
  entries
    .filter((entry) => entry.kind === "subtree")
    .forEach((entry) => {
      const collision = claimed.find((path) => subtreeCollides(entry.path, path));

      if (collision) {
        console.error(`[runtime-routes] Route subtree "${entry.path}" collides with "${collision}", entry dropped — one would silently shadow the other.`);
        return;
      }
      const pattern = toSubtreePattern(entry.path);

      // The pattern joins the claimed list, so a later subtree nesting into this one is caught from
      // either side; the base is kept separately because the flat pass below tests membership of a
      // range rather than equality of two addresses.
      claimed.push(pattern);
      subtreeBases.push(entry.path);
      additions.push({ path: pattern, component: createScriptMountComponent(entry) });
    });

  entries.forEach((entry) => {
    if (entry.kind === "subtree" || entry.kind === "override-subtree") {
      return;
    }
    // Ahead of both branches, and for the override branch the only consultation of what is already
    // claimed. It can only fire for an address no app route declares — an app route inside the base
    // would have cost the subtree its own pass — so what it buys is an accurate report: otherwise an
    // override aimed inside a subtree is refused as matching no single-path route, which names
    // nothing of the subtree that actually holds the address.
    const enclosing = subtreeBases.find((base) => subtreeCollides(base, entry.path));

    if (enclosing) {
      console.error(`[runtime-routes] Route "${entry.path}" falls inside configured subtree "${enclosing}", entry dropped — the subtree already answers it.`);
      return;
    }

    if (entry.kind === "addition") {
      const collision = claimed.find((path) => patternsOverlap(entry.path, path));

      if (collision) {
        console.error(`[runtime-routes] Route "${entry.path}" collides with "${collision}", entry dropped — one would silently shadow the other.`);
        return;
      }
      // Pushed as we go so a second addition colliding with the first is caught too.
      claimed.push(entry.path);
      additions.push({ path: entry.path, component: createScriptMountComponent(entry) });
      return;
    }

    // Matched on the kind rather than reached by falling through the others, so that a kind added to
    // the union later cannot be treated as an override by default.
    if (entry.kind === "override") {
      // An override targeting a multi-pattern route (the five /casino patterns, say) lands
      // here as well: replacing one pattern of such a route would leave its siblings on the
      // old component, so the whole entry is dropped rather than partially applied.
      const target = effectiveRoutes.find((route) => route.path === entry.path);

      if (!target) {
        console.error(`[runtime-routes] Route override "${entry.path}" matches no single-path route, entry dropped.`);
        return;
      }

      if (overrideComponents.has(entry.path)) {
        console.error(`[runtime-routes] Route override "${entry.path}" is declared twice, later entry dropped — one would silently shadow the other.`);
        return;
      }
      overrideComponents.set(entry.path, createScriptMountComponent(entry));
    }
  });

  const overridden = effectiveRoutes.map((route) => {
    const component = typeof route.path === "string" ? overrideComponents.get(route.path) : undefined;

    return component ? { ...route, component } : route;
  });

  return [...overrideAdditions, ...additions, ...overridden];
}
