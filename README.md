# Rezonating Apps portfolio

GitHub Pages serves static files from the site root at https://rezonating.app/. Build locally with Node.js 22.13 or newer. The HTML, sitemap, robots file, social images, device artwork and documentation routes are generated files that belong alongside the source.

## Local review

```sh
npm ci
npm run build
npm test
python3 -m http.server 8274 --bind 127.0.0.1
```

Open [the local portfolio](http://127.0.0.1:8274/). In another terminal run `npm run test:browser` with Google Chrome installed. Set `REVIEW_DIR` to an existing folder outside the site to save viewport captures. Run `git diff --check` and review new files too. Building or serving the site locally does not publish it.

- The static check crawls internal paths, fragments, media, sitemap membership, HTML metadata, localization links, gallery references and release states.
- Browser tests use a fresh context at 320, 390 and 1366 pixels. They cover product pages, selected guides, support, filters, galleries, legacy URLs, page and store event attribution, JavaScript-disabled paths and a 2 MB resource budget. The budget counts encoded resources excluding the HTML document. Test on actual hardware before making device performance claims.
- Before publishing, check product status, storefront destinations, paid features, localization, usage rights, policy text and effective dates. Keep unpublished material out of a public release. A preview is reachable from the homepage even with `noindex`. Everything in a published site tree can be public.

## Authoring

- [Catalog and artwork instructions](apps/README.md) cover adding, refreshing and releasing an app. Edit `js/apps-registry.js` and `apps/<slug>/config.json`. Keep existing slugs stable so old app links work.
- `scripts/build.cjs` renders the homepage, product and policy pages, support, tutorials, social artwork, sitemap and legacy routes. `scripts/media.cjs` creates responsive files under `assets/` from the original captures.
- `content/guides.json` contains the original walkthroughs. Match the same app and slug in `content/guide-translations.json` for each reviewed translation. Mica uses `apps/mica/docs/content/`, the existing Markdown sources and screenshot manifest through `scripts/docs.cjs`. Keep language alternates reciprocal and English-only topics marked as such.
- `content/policies/` holds support-only records for apps outside the portfolio. When adding one to the portfolio, migrate the approved text to its config and remove its separate support record to avoid duplicate paths.
- `css/discovery.css` and `js/site.js` handle the layout and interactive controls. `content/galaxy.html` and `js/galaxy.js` supply the homepage illustration. Preserve `.nojekyll` and `CNAME`.
- Check obsolete generated paths when renaming or removing content. Retain old published URLs using suitable redirect pages or aliases. Existing `app.html?id=`, `terms.html?id=` and `privacy.html?id=` links use `js/legacy.js` with an HTML list as fallback. The old documentation browser still supports screenshot authoring.

## Acquisition and release checks

Use `/apps/<slug>/` for marketing, `/support.html#<slug>` for support and `/privacy/<slug>/` for privacy. Verify each deployed HTTPS target, old in-app URL and country-specific Apple ID before updating any store record. Review canonical URLs and submit `/sitemap.xml` in the verified Search Console property after publication.

Direct App Store links are the default. For campaign links supply a verified public numeric Apple provider token to `npm run build` through `APPLE_PROVIDER_TOKEN`. Check for `pt`, `ct=web_<slug>` and `mt=8` in the output. Never supply signing secrets, private keys or account credentials. Keep private Apple exports, reports and drafts outside this repository.

`js/site.js` emits a `portfolio:metric` event on `window` with the event name, app slug, placement, language and path. The events are `view`, `store_click` and `guide_to_app`. Pages without a specific app use an empty slug. There is no collection endpoint. Check privacy requirements before adding analytics. Compare equivalent pre- and post-release periods in Search Console and App Store Connect and keep site clicks separate from downloads.
