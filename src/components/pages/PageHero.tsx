import type { ComponentProps } from "react";
import AboutHero from "@/components/about/AboutHero";
import { getRouteHero } from "@/lib/pageHero";

/**
 * A page's banner, with whatever the admin has said about it laid over the top.
 *
 * The counterpart of `PageBody`: that makes the middle of a built-in page
 * editable, this makes its banner editable. A page swaps `AboutHero` for this
 * and names its route; everything else about the call is unchanged, because
 * every prop is passed straight through.
 *
 * Only title, subtitle and photograph are overridable. The rest — height, the
 * wash over the picture, whether the title is outlined, where it sits in the
 * frame — is design, calibrated per page against the photograph it was drawn
 * over, and a select in the admin that let someone set a deep wash on a dark
 * hero would only produce an unreadable page. Those stay in code.
 */
export default async function PageHero({
  route,
  ...props
}: ComponentProps<typeof AboutHero> & { route: string }) {
  const override = await getRouteHero(route);
  return <AboutHero {...props} {...override} />;
}
