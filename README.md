# DALAYON Company Portfolio

## Run the site and visual editor

From the project root, run:

    npm ci
    npm run dev

- [Local site](http://localhost:4321/)
- [Visual editor](http://localhost:4321/admin/index.html#/~/_cms/home)

Use the port printed by Astro if it differs. Choose **Enter Edit Mode** to start editing.

## Edit a page template

Choose a page or case study in the **Page** picker. The outline lists **Header**, **Template**, and **Footer** in page order. Expand a group, choose **Add section**, or select an existing section to edit it. Expand a link or image list under a section to see its items. Drag a section or item within its list, or use **Move up** or **Move down** in its actions menu. **Save** writes the active group's changes. Manage pages, case studies, and Global Settings from Tina’s main menu.

Selecting a section or block opens its settings in the sidebar. Use **Page outline** to return to the section list or **Page settings** to edit the current page’s title and options. Use the eye button in the outline to show or hide a section or block in the preview, then save its group.

The Work index has a **Project listing** section that displays published case studies. Each case study has a **Case study story** section that displays the title, summary, cover, and **Story content** from that case study.

## Adjust an individual section

Open a section under **Sections**. In **Layout & typography**, use **Use global default** where offered to inherit the site-wide setting. An explicit value applies to the selected section. Media uses the available width on small screens. Hero and Call to Action can use either global button style.

## Add a new section type

Use **Add section** in the **Template** group to insert an existing section. For Image and Gallery, choose your images in the media picker and provide alt text for meaningful images. In Call to Action, enter the button label and a site path or HTTPS destination.

To extend the page Template menu, add a section template in `tina/page-sections.ts`, include its template name and saved fields in `src/content.config.ts`, and render it in `src/components/HomeSections.astro` or a component it uses. Use the same template name in all three places. Restart the local dev command if the editor still shows the previous schema.

## Edit Global Settings, the header, and the footer

Open **Global Settings** in TinaCMS. **Brand** contains the site name, logo, and favicon. Use **Colors**, **Typography**, **Page layout**, and **Buttons** to set the defaults and check the homepage preview before saving. Page content width applies to the main content, and case study text has its own reading width. The favicon appears in the browser tab after saving and reloading.

Under **Buttons**, open **Primary** or **Secondary** to set background, text, and border colors. Use the palette or set a custom color with the picker or a hex code. Clear the custom color to use the palette selection again.

Open **Header** or **Footer** from a page preview to edit the group across the site. In **Main header**, arrange **Header links** or add an **Announcement bar** to the group. In **Main footer**, manage footer text, links, and social links. For each link, enter a label and choose a published page or enter its destination manually. Social links use full HTTPS addresses.

The header lists your links first, followed by published pages opted into **Show in main navigation**. The outline marks those pages **Automatic**. Choose **Add to list** to edit the link or reorder it, then save the Header group. To remove an automatic link, turn off **Show in main navigation** for that page. Links to draft or missing site pages stay hidden. Set the default inquiry email under **Global Settings → Contact**. A Contact section’s own email takes precedence.

## Create standalone pages

Open **Pages** in the editor menu and choose **Add File**. Enter a title and check the suggested filename, which sets the URL. For example, `about` opens at `/about/`. Use **+** to add sections and **Save** to create the page.

Open the saved page from **Pages** to edit it with a live preview. **Draft** starts on and keeps the page out of production builds. After approval, turn it off and enable **Show in main navigation** if the page should appear in the site header.

## Edit case studies

Open **Case studies** in the editor menu. Add the project title, summary, and story. Use the cover description field to describe a meaningful cover image. Turn off **Draft** when a project is ready for a production build. **Show under Featured work** also lists that project on the homepage when it has a Featured work section.

The example case study is a draft for trying the editor. Replace it with approved work before publishing.

## Build and publish

    npm run build
    npm run preview

The build writes the public static site to dist/. Local editor tools, draft pages, and draft case studies are excluded. TinaCMS saves edits under src/content/ for review and commit through Git. Staff access to a hosted editor would need a hosted TinaCMS setup and a GitHub connection.
