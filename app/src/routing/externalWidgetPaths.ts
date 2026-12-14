// Addresses served by an out-of-repo widget script that mounts at body level. The
// script exposes no manifest of the paths it owns, so they have to be listed here to
// be recognised as valid — they declare no component, they only stop the address from
// reaching the catch-all.
//
// The `:rest*` suffix (zero-or-more segments under path-to-regexp v1) is required
// because the widget routes on the first segment alone and rewrites anything below it
// — `/challenges/anything` becomes `/challenges/active` — so the prefix itself and any
// depth beneath it must both be recognised while the gate matches exactly.
//
// TODO(NS-1830): delete this list once teams can register their own pages.
export const EXTERNAL_WIDGET_PATHS: string[] = ["/streamers/:rest*", "/races/:rest*", "/challenges/:rest*", "/raffles/:rest*", "/missions-calendar/:rest*"];
