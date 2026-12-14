import { GameDisplay } from "../http/protocol";

export function prettyUrl(value: string): string {
  const a = "àáäâãåăæçèéëêǵḧìíïîḿńǹñòóöôœṕŕßśșțùúüûǘẃẍÿź·/_,:;";
  const b = "aaaaaaaaceeeeghiiiimnnnoooooprssstuuuuuwxyz------";
  const p = new RegExp(a.split("").join("|"), "g");
  return value
    .toString()
    .toLowerCase()
    .replace(/\s+/g, "-") // Replace spaces with -
    .replace(p, (c) => b.charAt(a.indexOf(c))) // Replace special characters
    .replace(/&/g, "-and-") // Replace & with ‘and’
    .replace(/[^\w-]+/g, "") // Remove all non-word characters
    .replace(/--+/g, "-") // Replace multiple - with single -
    .replace(/^-+/, "") // Trim - from start of text
    .replace(/-+$/, ""); // Trim - from end of text
}

export function toLaunchUrl(gameId: string | number | undefined, name: string | undefined, display?: GameDisplay): string {
  // EMBEDDED games are hosted only by BlinkCasinoGameView at /originals. Routing them through
  // /casino/play mounts CasinoGameView first, which launches once and then redirects here anyway —
  // two mounts, two launches. Link straight to /originals to keep it a single launch.
  if (name && display === GameDisplay.EMBEDDED) {
    return `/originals/${prettyUrl(name)}`;
  }
  return `/casino/play/${gameId ?? ""}/${prettyUrl(`${name ? name : ""}`)}/auto`;
}

/**
 *
 * @param url - url from contentful ( SEO )
 */

export function formatUrl(url?: string) {
  if (!url) return;
  let formatedUrl = url;
  if (/^\/\//.test(formatedUrl)) {
    formatedUrl = "https:" + formatedUrl;
  }
  return formatedUrl;
}
