import { cache } from "react";
import config from "@payload-config";
import { getPayload } from "payload";
import { getRequestTenant } from "./tenantContent";
import { mediaUrl } from "./homeBlockTypes";
import { slugForRoute } from "./pageLayout";

/**
 * The banner at the top of a page built in code, as overridden in the admin.
 *
 * The body of these pages has been editable for a while — a Pages record holds
 * a list of sections and `layoutMode` says where they go. The banner was not,
 * and it is the part an editor reaches for first: the title, the line under it
 * and the photograph are the page's headline, and they were three string
 * literals in a `.tsx` file. "Change the history page" means that text as much
 * as it means the paragraphs below it.
 *
 * The columns this reads have existed since the Pages collection did — the
 * `hero` group was simply hidden on a built-in page — so nothing here needs a
 * migration. See collections/Pages.ts.
 *
 * Deliberately separate from `getRouteLayout` rather than folded into it. That
 * returns null unless sections are authored *and* the mode is not "inherit",
 * which is right for sections and wrong here: a page whose body is left
 * exactly as designed must still be able to carry its own title.
 */
export type PageHeroOverride = {
  title?: string;
  subtitle?: string;
  backgroundImage?: string;
};

/**
 * Layered the way the rest of the site's content is: a country's own record
 * wins, and a country that has not said anything follows amintl.org. So a
 * title changed once on the main site reaches all ~68 country sites.
 *
 * `cache()` keeps it to one query per route per request, because both
 * `generateMetadata` and the page itself ask.
 *
 * Every failure returns null, which renders the banner the page ships with.
 * That is the property worth keeping: this feature being unreachable costs the
 * override, never the page.
 */
export const getRouteHero = cache(async (route: string): Promise<PageHeroOverride | null> => {
  const slug = slugForRoute(route);
  const tenantId = getRequestTenant();

  try {
    const payload = await getPayload({ config });
    const result = await payload.find({
      collection: "pages",
      where: {
        and: [
          { slug: { equals: slug } },
          { published: { equals: true } },
          tenantId
            ? { or: [{ tenant: { equals: tenantId } }, { tenant: { exists: false } }] }
            : { tenant: { exists: false } },
        ],
      },
      limit: 2,
      // One deeper than the record itself, because the picture is an upload
      // field and what is wanted here is the file's address.
      depth: 2,
    });

    const docs = result.docs as unknown as {
      tenant?: { id?: string | number } | string | number | null;
      hero?: {
        heading?: string | null;
        subheading?: string | null;
        image?: { url?: string | null } | string | null;
      } | null;
    }[];

    const own = tenantId
      ? docs.find((doc) => {
          const tenant = doc.tenant;
          const id = tenant && typeof tenant === "object" ? tenant.id : tenant;
          return id != null && String(id) === tenantId;
        })
      : undefined;
    const doc = own ?? docs.find((row) => !row.tenant);
    if (!doc?.hero) return null;

    // Each field stands on its own: an editor who changes only the subtitle
    // keeps the designed title and photograph. An empty field is "as
    // designed", which is also what makes this reversible by clearing it.
    const override: PageHeroOverride = {};
    const title = doc.hero.heading?.trim();
    const subtitle = doc.hero.subheading?.trim();
    const image = mediaUrl(doc.hero.image);
    if (title) override.title = title;
    if (subtitle) override.subtitle = subtitle;
    if (image) override.backgroundImage = image;

    return Object.keys(override).length > 0 ? override : null;
  } catch {
    return null;
  }
});
