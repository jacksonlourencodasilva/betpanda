import { Helmet } from "react-helmet";

/** Marks a failed CMS load with a 503 so the prerender crawler retries instead of caching what was rendered. */
export function NewsUnavailableMeta(): JSX.Element {
  return (
    <Helmet>
      <meta
        name="prerender-status-code"
        content="503"
      />
    </Helmet>
  );
}
