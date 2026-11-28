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

Use the port printed by Astro if it differs. Choose **Enter Edit Mode** if prompted. Edit the page or section and click **Save** in Tina. Save each group you edit.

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

Use **Desktop** or **Mobile** above the live preview to check both layouts while editing. Mobile uses a centered 390 px preview when space is available.

Use **Undo** and **Redo** beside the preview size controls to step through your edits. **Save** keeps the current history. Click **Save** again to write an undo or redo to the content files. Opening another page starts a fresh history, and **Reset** clears the selected group’s history.

Press **Ctrl+Z** to undo and **Ctrl+Y** to redo builder edits from the preview or sidebar. Text fields retain their own editing shortcuts while focused.

The **Preview inspector** is on by default. Click an outlined section or block to open its settings. Use the pointer icon beside **Desktop / Mobile** or press **Ctrl+Shift+I** to turn the inspector off and try links and controls in the preview.

The main menu groups Homepage under **Main page**, Pages, Case studies, and Blogs under **Pages**, and Header, Footer, and Global Settings under **Global**. The **Site** menu holds the Media Manager.

## Edit a page template

Copy fields in Tina have a rich-text toolbar. Use bold and italic in headings, and add subheadings, links, or lists in longer text. Captions and announcements also support inline links.

Choose a page, case study, or blog post in the **Page** picker. The outline lists **Header**, **Template**, and **Footer** in page order. Expand a group, choose **Add section**, or select an existing section to edit it. Expand a link or image list under a section to see its items. Drag a section or item within its list, or use **Move up** or **Move down** in its actions menu. **Save** writes the active group's changes. Manage collections from Tina’s main menu.

Selecting a section or block opens its settings in the sidebar. Expand settings groups such as **Layout**, **Typography**, or **Appearance** in that panel. Use **Page outline** to return to the section list or **Page settings** to edit the current page’s title and options. Use the eye button in the outline to show or hide a section or block in the preview, then save its group.

Open **Pages → Work** to edit the `/work/` index. Its **Project listing** section displays published case studies. Each case study has a **Case study story** section that displays its title, summary, cover, and **Story content**.

## Adjust an individual section

Section and block editors group related fields under headings such as **Content**, **Image**, and **Links**. Lists such as **Slides**, **Images**, and **Footer blocks** appear first. Open a section’s **Padding** panel to set **Top**, **Bottom**, **Mobile top**, and **Mobile bottom**. Mobile follows the desktop value until you choose a mobile preset or **Custom**. Custom padding accepts 0–100 px.

Open a section under **Sections**. In **Typography**, use **Use global default** where offered to inherit the site-wide setting. An explicit value applies to the selected section. Media uses the available width on small screens. Hero and Call to Action can use either global button style.

Open **Homepage → Template → Hero** to edit the heading and text under **Content**. Use **Buttons** to set a primary link and an optional second button. The primary button defaults to Work when its link is blank. Use **Media 1** for the main image and **Mobile media** for an optional mobile image. **Layout** controls media position, alignment, gap, width, and height. Use **Appearance** for background and text colors.

Hero images appear behind the text by default. Use **Layout → Media position** to choose **Below text** or a split layout. For a banner, set **Alignment**, **Position**, and **Height**. With an image selected, use **Appearance → Media overlay** for a solid tint or gradient. The first section’s **Full screen** height includes the space used by the header and announcement bar. A Banner with no image displays as a text Hero.

## Add a new section type

Use **Add section** in the **Template** group to insert an existing section. For Image and Gallery, choose your images in the media picker and provide alt text for meaningful images. In Call to Action, enter the button label and a site path or HTTPS destination.

Choose **Slideshow** to add slides to the current page. Under **Slides**, add and reorder slides, then open a slide to edit its image, text, and button. In **Button**, turn on **Make slide clickable** to apply its **Link** to the whole banner. Leave **Label** blank to link the banner without showing a button. Open **Button colors** to adjust regular and hover colors.

Open a slide’s **Typography** settings to change the heading, body text, and button text sizes for that slide. Heading presets scale with the preview width.

In the slideshow’s section settings, **Width** controls the section width and **Content position** places content **On media** or **Below media**. Under **Media height**, choose **Adapt to image** to use the proportions of each slide’s desktop or mobile image. Choose **Adapt to first slide image** to use the first visible slide with an image as the height reference. Later images fill that same area and can crop if their proportions differ. Under **Padding**, both **Top** and **Bottom** default to **None**. Choose **Custom** to set either edge from 0 to 100 px.

Under **Navigation**, use **Icons** to show chevrons and **Pagination** to choose dots, a counter, or none. Use **Controls placement** to put navigation over the image or below the slide. For chevrons over the image, use **Arrow visibility** to choose when they appear.

**Allow drag and swipe** and **Loop slides** are on by default. Visitors can also focus the slideshow and use the left and right arrow keys. When **Auto-rotate slides** is on, set **Speed** and use **Hide Play/Pause button** if you want the slideshow to keep rotating with the button hidden. Hover pauses rotation temporarily. Visitors can stop playback by pressing **Escape** while focused on the slideshow. Selecting a slide in Tina’s outline holds it in view while you edit.

Open any slide to find **Layout** and **Media overlay**. Set **Alignment** and **Position** in Layout. These settings apply when the slide has content over its image. The defaults place copy at the bottom left over the original gradient. Choose **Solid** or **Gradient** for a custom color and opacity, or choose **Off** to remove the tint. Choose **Width → Full** in the slideshow’s section settings to extend it across the page.

To extend the page Template menu, add a section template in `tina/page-sections.ts`, include its template name and saved fields in `src/content.config.ts`, and render it in `src/components/HomeSections.astro` or a component it uses. Use the same template name in all three places. Restart the local dev command if the editor still shows the previous schema.

## Edit Global Settings, the header, and the footer

Open **Global Settings** in TinaCMS. **Brand** contains the site name, logo, and favicon. Use **Colors**, **Typography**, **Page layout**, and **Buttons** to set the defaults and check the homepage preview before saving. Page content width applies to the main content, and case study text has its own reading width. The favicon appears in the browser tab after saving and reloading.

Under **Buttons**, open **Primary** or **Secondary** to set background, text, and border colors. Use the palette or set a custom color with the picker or a hex code. Clear the custom color to use the palette selection again.

Open **Header** or **Footer** from a page preview to edit the group across the site. In **Main header**, arrange **Header links** or add an **Announcement bar** to the group.

Under **Footer → Main footer**, edit **Brand**, **Explore**, and **Contact**, or add another Menu or Text block. Brand uses the logo or site name from Global Settings. Contact uses its own link or email, then the default inquiry email. Under **Policies and links**, edit the copyright notice, policy links, and social media links. The copyright notice defaults to the current year and site name. The public footer shows Contact and link blocks once they have usable destinations. Choose a published page or enter a destination for each link. Social links use full HTTPS addresses.

The **Main header** panel groups logo position, menu layout and links, appearance, and color overrides. Upload the logo and set its desktop and mobile heights in **Global Settings → Brand**. Select **Bottom row** in the Menu panel to access bottom-row colors and the divider between rows.

In **Header → Announcement bar**, add and reorder messages and give them optional destinations. Open **Display** and choose **Slider** or **Grid**. With Slider, enable automatic rotation, set the interval, or hide the arrows. Using an arrow restarts the timer when autoplay is on. Hiding the arrows with autoplay off shows every message. Selecting an individual announcement in the editor holds it in view while you edit. Grid shows up to three columns and stacks on small screens.

The header lists your links first, followed by published pages opted into **Show in main navigation**. The outline marks those pages **Automatic**. Choose **Add to list** to edit the link or reorder it, then save the Header group. To remove an automatic link, turn off **Show in main navigation** for that page. Links to draft or missing site pages stay hidden. Set the default inquiry email under **Global Settings → Contact**. A Contact section’s own email takes precedence.

## Create standalone pages

Open **Pages** in the editor menu and choose **Add File**. Enter a title and check the suggested filename, which sets the URL. For example, `about` opens at `/about/`. Use **+** to add sections and **Save** to create the page.

Open the saved page from **Pages** to edit it with a live preview. **Draft** starts on and keeps the page out of production builds. After approval, turn it off and enable **Show in main navigation** if the page should appear in the site header.

## Edit case studies

Open **Case studies** in the editor menu. Add the project title, summary, and story. Use the cover description field to describe a meaningful cover image. Turn off **Draft** when a project is ready for a production build. **Show under Featured work** also lists that project on the homepage when it has a Featured work section.

The example case study is a draft for trying the editor. Replace it with approved work before publishing.

## Edit blog posts

Open **Blogs** in the main menu and choose **Add File**. Enter a title, summary, and post content. You can also add a cover image and SEO overrides. Turn off **Draft** when the post is ready for the public build. Published posts appear at `/blog/<slug>/` and in date order on `/blog/`.

The example blog post is a draft for trying the editor.

Open **Pages → Blog** to edit the index and its **Blog posts** section. Enable **Show in main navigation** there to add Blog to the global header.

## Edit SEO metadata

In **Global Settings → SEO**, set the default meta description and social sharing image. On any page, case study, or blog post, open **Page settings → SEO** to override the title, description, or image. Clear a field to use its fallback. The SEO title updates the browser tab and metadata. It leaves the page heading and navigation label as entered. Case studies and blog posts fall back to their summary and cover before using the global defaults.

## Build and publish

    npm run build
    npm run preview

The build writes the public static site to dist/. Local editor tools and draft content are excluded. TinaCMS saves edits under src/content/ for review and commit through Git. Staff access to a hosted editor would need a hosted TinaCMS setup and a GitHub connection.

For a production build, set `SITE_URL` to the final site origin. Netlify-hosted production builds use Netlify’s `URL` when `SITE_URL` is unset. For a manual production upload from PowerShell, set the origin before building:

```powershell
$env:SITE_URL = 'https://your-production-domain.example'
npm run build
```

With a production origin, Astro generates canonical URLs, absolute social sharing image URLs, and a sitemap linked in `robots.txt`. Builds without a production origin and Netlify preview builds emit `noindex` and omit the sitemap. For a manual preview, build with `SITE_URL` unset.
