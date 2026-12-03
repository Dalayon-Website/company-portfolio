# DALAYON Company Portfolio

## Run the site and visual editor

### 1. Clone the repository once

Install Git and Node.js 22.23.4 or newer. Accept your GitHub invitation. You’ll need **Write** access to push a review branch to the DALAYON repository.

```powershell
git clone https://github.com/Dalayon-Website/company-portfolio.git
cd company-portfolio
npm ci
```

### 2. Pull the latest changes and start Tina

From the `company-portfolio` folder, start each task on a fresh branch. Use a branch name that describes your edit, like `content/homepage-update`.

```powershell
git switch main
git pull --ff-only
git switch -c content/homepage-update
```

If the pull updated `package-lock.json`, run `npm ci` again. Start Astro and Tina together.

```powershell
npm run dev
```

- [Local site](http://localhost:4321/)
- [Visual editor](http://localhost:4321/admin/index.html#/~/_cms/home)

Use the port printed by Astro if it differs. Choose **Enter Edit Mode** if prompted. Edit the page or section and use the active group’s save button in Tina. Save each group you edit.

### 3. Send your changes for review

Open a second terminal in the project folder, or press **Ctrl+C** to stop the local server. Check which files changed. This example stages a Homepage edit. Stage the files you changed and include any new images from `public/uploads/`.

```powershell
git status --short
git add src/content/pages/home.json
git commit -m "Update homepage copy"
git push -u origin content/homepage-update
```

On GitHub, choose **Compare & pull request**. Set **base** to `main` and **compare** to your branch. Summarize the edits, attach a screenshot if the layout changed, and request a review from the project owner. The project owner will merge and publish approved changes. [Open the repository’s compare page](https://github.com/Dalayon-Website/company-portfolio/compare)

## Use the visual editor

Use **Desktop**, **Laptop**, **Tablet**, or **Mobile** above the live preview to check different screen sizes while editing. Mobile uses a centered 390 px preview when space is available.

On a narrow screen, use **Sections**, **Settings**, and **Preview** at the bottom of the editor. Selecting a section opens its **Settings**. **Preview** fills the screen with the current draft, including unsaved edits.

Click **Open saved preview** in the desktop toolbar or mobile Preview view to open the last saved version in a separate browser tab. Saved drafts can be previewed this way too.

If you leave a document with unsaved edits, choose **Stay**, **Discard and leave**, or **Save and leave**. On a new document, choose **Stay** and use the form’s **Save** button to create the draft.

Use **Undo** and **Redo** beside the preview size controls to step through your edits. Saving keeps the current history. Use the active group’s save button to write an undo or redo to the content files. Opening another page starts a fresh history, and **Reset** clears the selected group’s history.

Press **Ctrl+Z** to undo and **Ctrl+Y** to redo builder edits from the preview or sidebar. Text fields retain their own editing shortcuts while focused.

The **Preview inspector** is on by default. Click an outlined section or block to open its settings. Use the pointer icon beside **Desktop / Mobile** or press **Ctrl+Shift+I** to turn the inspector off and try links and controls in the preview.

The main menu groups Homepage under **Main page**, Pages, Case studies, and Blogs under **Pages**, and Header, Footer, and Global Settings under **Global**. The **Site** menu holds the Media Manager. Use **Search** in the Pages, Case studies, or Blogs collection to find documents.

## Edit a page template

Copy fields in Tina have a rich-text toolbar. Use bold and italic in headings, and add subheadings, links, or lists in longer text. Captions and announcements also support inline links.

Choose a page, case study, or blog post in the **Page** picker. The outline lists **Header**, **Template**, and **Footer** in page order. Use **Find a section** to search existing sections and blocks, or choose **Add section** to insert one. Expand a link or image list under a section to see its items. Drag a section or item within its list, or use **Move up** or **Move down** in its actions menu. **Save page**, **Save header**, or **Save footer** writes the active group's changes and keeps the live preview open. A blue line shows save progress, then **Changes saved** confirms success. Manage collections from Tina’s main menu.

Selecting a section or block opens its settings in the sidebar. Expand settings groups such as **Layout**, **Typography**, or **Appearance** in that panel. Use **Page outline** to return to the section list or **Page settings** to edit the current page’s title and options. The info button beside **Page settings** explains what belongs there. Use the eye button in the outline to show or hide a section or block in the preview, then save its group. Use a section’s action menu to **Add above**, **Add below**, or **Duplicate** its content and settings. You can duplicate individual blocks from their action menus too.

Open **Publish readiness** below **Referenced Files** to review sample copy, missing content, CTA destinations, and image descriptions. Blocking issues appear first, grouped by section. Select an item to jump to its settings. The panel shows unsaved groups and the saved visibility. Push saved changes and check Netlify Deploys for the public deployment.

Open **Pages → Work** to edit the `/work/` index. Its **Project listing** section displays published case studies. Each case study has a **Case study story** section that displays its title, summary, cover, and **Story content**.

## Adjust an individual section

Section and block editors group related fields under headings such as **Content**, **Image**, and **Links**. Lists such as **Slides**, **Images**, and **Footer blocks** appear first. Open a section’s **Padding** panel to set **Top**, **Bottom**, **Mobile top**, and **Mobile bottom**. Mobile follows the desktop value until you choose a mobile preset or **Custom**. Custom padding accepts 0–100 px.

Open a section under **Sections**. In **Typography**, use **Use global default** where offered to inherit the site-wide setting. An explicit value applies to the selected section. Use **Mobile heading size**, **Mobile text size**, or **Mobile button text size** where available. **Same as desktop** keeps the existing responsive typography. Media uses the available width on small screens. Hero and Image with text can use either global button style.

Open **Homepage → Template → Hero** to edit the heading and text under **Content**. Use **Buttons** to set a primary link and an optional second button. The primary button defaults to Work when its link is blank. Use **Media 1** for the main image and **Mobile media** for an optional mobile image. **Layout** controls media position, alignment, gap, width, and height. Use **Appearance** for background and text colors.

Hero images appear behind the text by default. Use **Layout → Media position** to choose **Below text** or a split layout. For a banner, set **Alignment**, **Position**, and **Height**. Choose **Adapt to image** to size the banner from the selected desktop or mobile image without cropping. The banner can grow if the text needs more room. With an image selected, use **Appearance → Media overlay** for a solid tint or gradient. The first section’s **Full screen** height includes the space used by the header and announcement bar. A Banner with no image displays as a text Hero.

## Add a new section type

Use **Add section** in the **Template** group to insert an existing section. For **Image with text** and **Gallery**, choose your images in the media picker and provide alt text for meaningful images.

In **Add section**, expand or collapse categories and browse sections alphabetically. Search by name, category, or purpose. Hover or focus an option for a layout preview, then select it to insert the section. Start an empty page with **Use Services layout**, or add **Use Case study layout** when a case study contains only its story. Fill in the starting sections and save the Template group.

Choose **Image with text** to pair an image with a heading, formatted copy, and an optional button. Use **Image** for desktop and mobile images, aspect ratio, and caption. Use **Layout** for placement, width, and text alignment. The chosen image-first or text-first order also applies when the layout stacks on mobile.

Choose **Rich text** for a section with reorderable **Heading**, **Text**, and **Button** blocks. Use **Layout** to set direction, alignment, gap, and width. Horizontal blocks stack on mobile. **Appearance** sets section colors, and **Padding** has separate desktop and mobile controls. Existing Text sections open as Rich text with their saved copy in blocks.

Choose **Slideshow** to add slides to the current page. Under **Slides**, add and reorder slides, then open a slide to edit its image, text, and button. In **Button**, turn on **Make slide clickable** to apply its **Link** to the whole banner. Leave **Label** blank to link the banner without showing a button. Open **Button colors** to adjust regular and hover colors.

Open the slideshow’s **Typography** settings to set sizes for all slides. An individual slide can override the heading, text, and button sizes. Heading presets scale with the preview width.

In the slideshow’s section settings, **Width** controls the section width and **Content position** places content **On media** or **Below media**. Under **Media height**, choose **Adapt to image** to use the proportions of each slide’s desktop or mobile image. Choose **Adapt to first slide image** to use the first visible slide with an image as the height reference. Later images fill that same area and can crop if their proportions differ. Under **Padding**, both **Top** and **Bottom** default to **None**. Choose **Custom** to set either edge from 0 to 100 px.

Under **Navigation**, use **Icons** to show chevrons and **Pagination** to choose dots, a counter, or none. Use **Controls placement** to put navigation over the image or below the slide. For chevrons over the image, use **Arrow visibility** to choose when they appear.

**Allow drag and swipe** and **Loop slides** are on by default. Visitors can also focus the slideshow and use the left and right arrow keys. When **Auto-rotate slides** is on, set **Speed** and use **Hide Play/Pause for mouse** to hide the button on devices that only use a mouse pointer. Touch screens always show the playback button when slides auto-rotate. Hover pauses rotation temporarily. Visitors can stop playback by pressing **Escape** while focused on the slideshow. Selecting a slide in Tina’s outline holds it in view while you edit.

Open any slide to find **Layout** and **Media overlay**. Set **Alignment** and **Position** in Layout. These settings apply when the slide has content over its image. The defaults place copy at the bottom left over the original gradient. Choose **Solid** or **Gradient** for a custom color and opacity, or choose **Off** to remove the tint. Choose **Width → Full** in the slideshow’s section settings to extend it across the page.

To extend the page Template menu, add a section template in `tina/page-sections.ts`, include its template name and saved fields in `src/content.config.ts`, and render it in `src/components/HomeSections.astro` or a component it uses. Use the same template name in all three places. Restart the local dev command if the editor still shows the previous schema.

In **Template → Add section**, choose **Marquee**, **Email signup**, **Blog posts**, **Video**, **FAQ**, **Multicolumn**, or **Multirow**. Their Layout, Typography, Appearance, and Padding panels include mobile controls. Empty sections show placeholders in Tina’s preview, and you can click a placeholder with the preview inspector to open its settings. Add and reorder marquee blocks, questions, columns, and rows from the outline.

In **Gallery → Layout**, choose **Grid** for an even set of images, **Slideshow** for one image at a time, **Carousel** for a horizontal strip, or **Editorial** for a layout with larger featured images. Empty galleries use thumbnail placeholders in the editor preview.

- **Marquee** repeats Text, Icon, Logo, and Divider blocks. Layout sets the direction, speed, block spacing, width, and optional heading. Marquee uses edge-to-edge **Full width** by default. Add a custom logo or use the logo from Global Settings. Visitors who prefer reduced motion see a static strip.
- **Email signup** offers stacked and side-by-side layouts, desktop and mobile form widths, and an integrated or separate submit button. Submissions go to **Netlify → Forms → newsletter** for the homepage, or a page-specific form on other routes. To send newsletters, export the entries or connect an email provider separately.
- **Blog posts** shows published posts newest first in the preview and on the site. Choose Grid, Carousel, or Editorial, set a post limit and card spacing, and optionally use a carousel on mobile. **Post cards** sets the image shape, alignment, and whether to show the cover, date, author, or summary.
- **Video** can use an MP4 or WebM from Tina’s media library, a direct file URL, or a YouTube or Vimeo link. Set a cover image, aspect ratio, desktop and mobile widths, and optional looping or muted autoplay. Local videos can use an English WebVTT file. Add optional caption text and a link in **Caption**.
- **FAQ** uses rows with right-aligned carets and smoothly expanding rich-text answers. Use **Layout → Show question borders** to add row dividers. Layout can also open the first question by default.
- **Multicolumn** starts with three plain, centered columns that stack on mobile. Set column counts, alignment, spacing, or borders in **Layout**. Open a column in the outline to edit its image, text, button, alignment, image ratio, spacing, or desktop and mobile typography.
- **Multirow** uses repeatable Image with text rows. Set their desktop placement, mobile order, image size, alignment, and spacing under Layout. Each row can override the shared image and text settings.

## Edit Global Settings, the header, and the footer

Open **Global Settings** in TinaCMS. **Brand** contains the site name, logo, and favicon. Use **Colors**, **Typography**, **Page layout**, and **Buttons** to set the defaults and check the homepage preview before saving. Page content width applies to the main content, and case study text has its own reading width. The favicon appears in the browser tab after saving and reloading.

Under **Buttons**, open **Primary** or **Secondary** to set background, text, and border colors. Use the palette or set a custom color with the picker or a hex code. Clear the custom color to use the palette selection again.

Open **Header** or **Footer** from a page preview to edit the group across the site. In **Main header**, arrange **Header links** or add an **Announcement bar** to the group.

Under **Footer → Main footer**, edit **Brand**, **Explore**, and **Contact**, or add another Menu or Text block. Brand uses the logo or site name from Global Settings. Contact uses its own link or email, then the default inquiry email. Under **Policies and links**, edit the copyright notice, policy links, and social media links. The copyright notice defaults to the current year and site name. The public footer shows Contact and link blocks once they have usable destinations. Choose a published page or enter a destination for each link. Social links use full HTTPS addresses.

The **Main header** panel groups logo position, menu layout and links, appearance, and color overrides. Upload the logo and set its desktop and mobile heights in **Global Settings → Brand**. Select **Bottom row** in the Menu panel to access bottom-row colors and the divider between rows.

In **Header → Announcement bar**, add and reorder messages and give them optional destinations. Open **Display** and choose **Slider** or **Grid**. With Slider, enable automatic rotation, set the interval, or hide the arrows. Using an arrow restarts the timer when autoplay is on. Hiding the arrows with autoplay off shows every message. Selecting an individual announcement in the editor holds it in view while you edit. Grid shows up to three columns and stacks on small screens.

The header lists your links first, followed by published pages opted into **Show in main navigation**. The outline marks those pages **Automatic**. Choose **Add to list** to edit the link or reorder it, then save the Header group. To remove an automatic link, turn off **Show in main navigation** for that page. Links to draft or missing site pages stay hidden. Set the default inquiry email under **Global Settings → Contact**. The Contact form section can show a direct email link beneath the form. Its own email takes precedence over the global inquiry email.

## Create standalone pages

Open **Pages** in the editor menu and choose **Add File**. Enter a title and check the suggested filename, which sets the URL. For example, `about` opens at `/about/`. Use **+** to add sections and **Save** to create the page.

Use **Visibility** to find drafts or published documents in Pages, Blogs, and Case studies. Blogs and Case studies also have a **Category** filter. Use **Search** with either filter to narrow the results. Clear the filters to return to Tina’s standard file table and file actions.

Open the saved page from **Pages** to edit it with a live preview. **Content visibility** starts as **Draft**. Choose **Ready to publish** after approval and check Netlify for the deployment. Enable **Show in main navigation** to add the page to the site header after deployment.

## Edit case studies

Open **Case studies** in the editor menu. In **Page settings**, edit the title, summary, story, author, date, and cover. Choose or add a **Case study category** and open **Search engine listing** to preview the search title, description, and URL. Set **Content visibility** to **Ready to publish** when the project is ready for a production build. The Case studies list shows the saved **Category** and **Status**.

Use the three-dot menu beside a folder or in its breadcrumb to **Rename folder** or **Delete folder**. Enter a new folder name to review the case study URLs that will change. Copy any offered rules into `public/_redirects` before publishing the rename to Netlify. Deleting removes the folder and its contents after you confirm. Push local changes to sync the folders with TinaCloud. Hosted folder actions are available to the configured TinaCloud project owner and users whose sign-in response identifies them as project admins.

Open **Case study story → Layout** to set the content width and the desktop or mobile position of the story. Open **Typography** to set the text alignment for each device. **Show under Featured work** includes the published project in Featured work sections. The **Case study category** filter is available in **Featured work** and **Project listing**. In **Featured work → Layout**, choose **Grid** or **List** and set **Projects to show**. Grid offers separate column settings for desktop and mobile.

The example case study is a draft for trying the editor. Replace it with approved work before publishing.

## Edit blog posts

Open **Blogs** in the main menu and choose **Add File**. Enter a title, summary, and post content. You can also add an author, date, cover image, and SEO overrides. Use **Page settings** to edit the author, choose or add a **Blog category**, and preview the **Search engine listing**. Save the post to make a new category available in the other blog category selectors. Set **Content visibility** to **Ready to publish** when the post is ready for the public build. Use the **Category** and **Status** columns in the Blogs list to review saved posts. Published posts appear at `/blog/<slug>/` and in date order on `/blog/`.

The example blog post is a draft for trying the editor.

Open **Pages → Blog** to edit the index and its **Blog posts** section. Enable **Show in main navigation** there to add Blog to the global header.

In **Homepage → Blog posts**, use **Blog category** to show all categories or one category. The section only shows published posts, in the editor preview and on the live site.

To clear a category from one entry, choose **Uncategorized** and save it. To remove a shared category, choose **Manage categories** beside the category picker, open **Article categories** in Global Settings, select **Remove**, and save. Entries in a removed category appear as uncategorized, and sections using its filter show all published entries. Select **Restore** and save to bring back the category and its earlier assignments.

## Edit SEO metadata

In **Global Settings → SEO**, set the default meta description and social sharing image. On any page, case study, or blog post, open **Page settings → SEO** to override the title, description, or image. Clear a field to use its fallback. The SEO title updates the browser tab and metadata. It leaves the page heading and navigation label as entered. Case studies and blog posts fall back to their summary and cover before using the global defaults.

## Contact form submissions

Add or edit **Contact form** in a page’s Template. Open **Form** to choose its width, show or hide the optional phone field, and style the submit button. The preview lets you inspect the form before publishing.

Netlify stores homepage inquiries under **DALAYON project → Forms → contact**. Open a submission to read the visitor’s name, email, phone if provided, and message. Use **Download as CSV** to export verified submissions. [Netlify form submissions](https://docs.netlify.com/manage/forms/submissions/)

When connecting the GitHub repository to the intended Netlify project:

1. Enable **Forms → Enable form detection** before deploying the approved build. [Netlify Forms setup](https://docs.netlify.com/manage/forms/setup/)
2. After deployment, send one clearly labeled test inquiry from the hosted homepage. Confirm the success page appears and the message is listed under **Forms → contact**.
3. If DALAYON wants email copies, add its chosen address under **Forms → Submission notifications** and check delivery with a test inquiry. [Netlify form notifications](https://docs.netlify.com/manage/forms/notifications/)

## Build and publish

    npm run build
    npm run preview

The standard build writes the public static site to `dist/`. Local editor tools and draft content are excluded. The local TinaCMS editor saves edits under `src/content/` for review and commit through Git.

### Enable online editing on Netlify

1. In TinaCloud, connect the `company-portfolio` repository and add the deployed site's origin under **Configuration → Site URLs**. Use the origin without `/admin`. Create a read-only token for the branch being deployed.
2. In the Netlify project, add `NEXT_PUBLIC_TINA_CLIENT_ID` and `TINA_TOKEN` with Builds and Functions scopes. Use the project Client ID and read-only token from TinaCloud. Store the token as a secret in Netlify.
3. Keep **Auto publish** off under **Activity → Deploys**. Updates to the connected `main` branch queue builds for review. Netlify runs `npm run build:netlify` using the committed `tina/tina-lock.json`. With both variables set it includes the authenticated admin and preview routes. With neither set it builds the public static site. For hosted document search, add the TinaCloud Search token as the secret `TINA_SEARCH_TOKEN`. Enable Builds if your plan lets you choose scopes.
4. Review the staged build in Netlify. The project owner uses **Publish deploy** when ready. After the first publication with the hosted editor, sign in at `/admin/index.html` on the deployed origin and verify **Open saved preview**. Netlify supplies the branch for the deployment. Set `NEXT_PUBLIC_TINA_BRANCH` only if the editor should use a different branch.

Keep using `npm run dev` for local editing. TinaCloud saves are GitHub commits. If the repository is public, saved draft files are visible on GitHub, so keep private drafts local. Pull changes committed by the online editor before editing the same content locally. [TinaCloud deployment setup](https://tina.io/docs/tinacloud/overview)

To enable hosted Case studies folder actions, create a GitHub fine-grained access token for only `Dalayon-Website/company-portfolio` with **Contents → Read and write**. Add it to the Netlify project as the secret `GITHUB_FOLDER_TOKEN` in the production deploy context. Set `TINA_FOLDER_OWNER_ID` to the verified TinaCloud user ID of the project owner so the server can recognize that account when TinaCloud omits its role. Enable Functions for these settings if your plan lets you choose scopes. Folder actions on the connected branch create one GitHub commit and queue a Netlify build for review. [GitHub fine-grained access tokens](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens#creating-a-fine-grained-personal-access-token)

For a production build, set `SITE_URL` to the final site origin. Netlify-hosted production builds use Netlify’s `URL` when `SITE_URL` is unset. For a manual production upload from PowerShell, set the origin before building:

```powershell
$env:SITE_URL = 'https://your-production-domain.example'
npm run build
```

With a production origin, Astro generates canonical URLs, absolute social sharing image URLs, and a sitemap linked in `robots.txt`. Builds without a production origin and Netlify preview builds emit `noindex` and omit the sitemap. For a manual preview, build with `SITE_URL` unset.
