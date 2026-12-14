// Placeholder: the original operator seam was not in the source maps.
// With no operator pinned, the app uses its own route table unchanged.
export function applyOperatorRoutes<T>(routes: T[], _operatorRoutes?: unknown): T[] {
  return routes;
}

export function resolveOperatorRoutes(): unknown {
  return undefined;
}
