# DALAYON Company Portfolio

## Run the site and visual editor

From the project root, run:

    npm ci
    npm run dev

- [Local site](http://localhost:4321/)
- [Visual editor](http://localhost:4321/admin/index.html#/~/_cms/home)

Use the port printed by Astro if it differs. Choose **Enter Edit Mode** to start editing.

## Edit the homepage

Open the Homepage document. Use **+** beside Sections to add a Hero, Featured work, Capabilities, Contact, Text, Image, Gallery, or Call to Action section. Drag the handle at the left of a section to reorder it. Edit its fields and use **Save** to write the updates to the homepage content file.

## Adjust an individual section

Open a section under **Sections** on the homepage or a standalone page. Add optional text above the heading or supporting text below the main copy. In **Layout & typography**, choose a width, heading size, body text size, top and bottom padding, and gap between content. Image and Gallery also have a media width control. Media uses the available width on small screens. Select **Default** to restore the original styling for a control, then preview and save your edits.

## Add a new section type

Use **Sections +** on the homepage or a standalone page to insert an existing section. For Image and Gallery, choose your images in the media picker and provide alt text for meaningful images. In Call to Action, enter the button label and a site path or HTTPS destination.

To extend the menu, add a template to the shared sections field in `tina/config.ts`, include its template name and saved fields in `src/content.config.ts`, and render the section in `src/components/HomeSections.astro` or a component it uses. Use the same template name in all three places. The local dev command updates Tina’s schema and editor. Add the section to a draft page to test editing and rendering before rolling it out.

## Edit site settings and navigation

Open **Site Settings** in TinaCMS and select the DALAYON document. Set the site name, header logo, default inquiry email, and footer text. Add and drag **Header links**, **Footer links**, or **Social links** to arrange them. Use a site path such as `/work/` or a full HTTPS address. Social links use HTTPS addresses.

The header lists your links first, followed by published pages opted into **Show in main navigation**. Add a page to Header links if you want to choose its exact position. Links to draft or missing site pages stay hidden. A Contact section’s own email takes precedence over the default inquiry email.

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
