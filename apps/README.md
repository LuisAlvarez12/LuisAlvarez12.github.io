# Maintaining the portfolio catalog

Use the [site review workflow](../README.md) after every change. Edit the app config and original assets. Rebuilding replaces generated `index.html` files.

## Import or refresh

Use the [portfolio import skill](../.agents/skills/import-portfolio-app/SKILL.md) or run the importer at the site root with an Apple link and a stable folder name. The importer needs Bash, Python 3, curl and network access.

```sh
./scripts/import-app.sh "https://apps.apple.com/us/app/id1631243885" cabinit
```

Storefront artwork is staged in a fresh `store-*` folder for review. Existing configs preserve the approved fields and receive a `storeReview` object. Choose the assets and text to keep, check the captions, then remove staging references and unused candidate files before publication. New imports are registered as previews and need editorial and policy fields before the build can pass. A manual addition also needs its folder name in `js/apps-registry.js`.

## Required review

Use [Lathe](lathe/config.json) for a released example and [Span](timedots/config.json) for a preview.

- Set `name`, `headline`, `subtitle`, `description`, `seoTitle` and `metaDescription`. Give the page a specific task and an accurate device or format. Keep the search title unique. Explain plan limits in `access` and list supported tasks in `features` as title and description pairs.
- Set `collection` for filtering, `category` for the short visible label and `platforms` using `iphone`, `ipad`, `mac` or `vision`. Check the released builds for every supported platform.
- Supply relative paths for `icon`, `coverImage` and `screenshots`. Use legible original artwork with permission and synthetic examples. Check for personal details, unsupported claims and outdated plan labels. Supply descriptive `captions` keyed by image path. For multiple galleries, add `screenshotSets` with a `platform` and an `images` array per set. Keep the default screenshots in the first gallery.
- Review `privacyPolicy` and `termsAndConditions`. Both need a `lastUpdated` value and `sections` containing a title and content or items. Review permissions, data flows, third parties, billing and deletion against the current build.
- For a preview set `inDevelopment` to true and leave `appStoreUrl` empty. For a release verify public availability and the numeric ID, set `inDevelopment` to false and use the exact `https://apps.apple.com/app/id…` URL without tracking parameters. Keep the stable folder name even if the app is renamed.
- Review the homepage ordering, related links, help and any new guides. Check the rendered result with and without JavaScript. Validate the support anchor, policy paths and direct store destination.

### Games

Set `"kind": "game"` on a game. An omitted kind means app. The homepage lists the two kinds under separate Apps and Games tabs, with `/#games` linking directly to Games. Release status still comes from `inDevelopment`. In-development games have no store links or sitemap entries. With scripts off, both lists are readable on the same page.

For games, each paragraph in `description` appears under How to play. List landscape filenames in `wideScreens` for a wider gallery frame. Optional `supportTopics` entries with a title and content appear on the shared support page. The in-game links for Hordes of Chaos should stay disabled until its HTTPS pages are live and checked.
