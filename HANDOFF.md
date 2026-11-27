# DALAYON Company Portfolio Handoff

**Status on 26 November 2026.** The Astro site and TinaCMS editor run locally. The private GitHub repository contains the initial Astro starter at `29305f2` on `main`. The Basics starter changes, visual editor, CMS page creation, homepage sections, and draft case study are in the local working tree and need review before they are committed.

- [DALAYON GitHub repository](https://github.com/Dalayon-Website/company-portfolio)
- [Astro tutorial and build journal](https://chatgpt.com/space/page_c459cd885f488191a8c61c1c5177d6b8)

## Start here

The active Windows checkout is `C:\Users\JMS\Documents\GitHub\company-portfolio`. Open that folder in VS Code and run commands at the root, where `package.json` lives. The verified toolchain is Node.js `24.16.0`, npm `11.14.1`, Astro `7.4.13`, and the official VS Code Astro extension.

Run `npm ci` to install from the lockfile. Start one development session with `npm run dev`. In this checkout, that command launches both Astro and TinaCMS. A fresh clone of the current GitHub `main` contains the Astro starter. Use the active checkout above for the local CMS work until it is committed and pushed.

```powershell
npm ci
npm run dev
```

- [Local site](http://localhost:4321/)
- [Local homepage editor](http://localhost:4321/admin/index.html#/~/_cms/home)

If those links already work, use the running session. Use the port Astro prints if it differs. To restart your session, press **Ctrl+C** in the terminal that started it. If the running session was started elsewhere, run `npm run astro -- dev stop` from the project root before starting `npm run dev` again.

## Where to make changes

Paths below are relative to the repository root.

| File or folder | Purpose |
| --- | --- |
| `src/pages/index.astro` | Homepage entry point |
| `src/layouts/Layout.astro` and `src/styles/site.css` | Shared layout and styling |
| `src/components/HomeSections.astro` | Renders Hero, Featured Work, Capabilities, Contact, and Text |
| `src/content/pages/home.json` | Homepage copy and section order |
| `src/content/settings/site.json` | Brand, global appearance, and default inquiry email |
| `src/content/header/` and `src/content/footer/` | Shared Header and Footer sections and links |
| `src/content/work-index/work.json` | Work index Template and position of the project listing |
| `src/content/site-pages/` and `src/pages/[slug].astro` | Standalone pages created in TinaCMS and their public routes |
| `src/content/projects/` and `src/content.config.ts` | Markdown case studies and their validation schema |
| `src/pages/work/` | Work index and generated case study pages |
| `tina/config.ts`, `src/editor/`, and `astro.editor.config.mjs` | Editor fields, live preview routes, and local development configuration |

Use either VS Code or TinaCMS to edit content. In TinaCMS, open **Homepage**, choose **Enter Edit Mode** if prompted, and use **+** and the drag handles to arrange sections. **Save** writes changes to the same files in `src/content/`. Edit the Astro components or CSS to change the design.

Open **Global Settings** to manage branding, colors, typography, page content width, buttons, and the default inquiry email. In a preview, **Template** edits the selected page and **Header** and **Footer** edit shared sections. Published pages opted into navigation appear after the links you arrange in the Header group. Draft and missing site pages are filtered from both menus.

Open **Pages** and choose **Add File** to create a standalone page. The filename determines its URL. New pages start as drafts. Open the saved **About** draft for an example. Turn off **Draft** after approval and select **Show in main navigation** to make the link appear in the site header.

Open **Case studies** to edit the example draft or add a real project. Keep **Draft** enabled during review. Turn it off after approval to include the project in the production site. **Show under Featured work** also puts it in the homepage’s Featured Work section when that section is present. The Contact section shows an email link once an inquiry address is entered.

## Verify the build

Start development once to generate the local TinaCMS types before running Astro’s type check.

```powershell
npm run astro -- check
npm run build
npm run preview
```

The type check and production build passed during setup. Adding and reordering a homepage section, saving it to disk, and previewing a case study edit were verified. The static build writes to `dist/`. The editor and preview routes are local, and draft pages and case studies stay out of the production build. TinaCMS generates local files under `.tina-local/` and `tina/__generated__/`, which Git ignores.

## Next developer session

- [ ] Add approved homepage copy and DALAYON’s inquiry email.
- [ ] Add one approved case study with a cover image, useful alt text, and the project outcome. Check its card, detail page, and mobile layout.
- [ ] Review the working tree, run the type check and production build, then commit and push the approved changes.
- [ ] Produce a hosted preview from GitHub and test the visitor path from the homepage through the case study to Contact.
- [ ] If DALAYON staff need browser access from their own computers, set up authenticated hosted editing and verify how a saved edit reaches GitHub and triggers a new build.
