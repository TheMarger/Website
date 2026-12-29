# Rafay Salman — Living Engineering Portfolio

A personal portfolio documenting my Electrical Engineering education at the
University of Toronto, technical projects and the connections between them.
The site uses Astro, TypeScript, Tailwind CSS and custom SVG and canvas
illustrations.

## Development

Install the version of Node.js specified by the project and lockfile
requirements, then run these commands from the repository root.

```sh
npm ci --include=optional
npm run dev
```

To test the production output locally:

```sh
npm run build
npm run preview
```

Astro writes the deployable static website to `dist/`. Dependencies and build
output are not committed to Git.

## Updating the portfolio

| Content | File or directory |
| --- | --- |
| Current academic year and semester | `src/data/courses.ts` — `featuredTerm` |
| Course information | `src/data/courses.ts` |
| Course notes | `src/content/courses/<course-code>/<topic>.md` |
| Projects and project previews | `src/data/projects.ts` |
| Project documentation | `src/content/projects/<project-slug>.md` |
| Skills and evidence links | `src/data/skills.ts` |
| Personal biography and portrait | `src/components/About.astro` |
| Professional contact links | `src/components/Footer.astro` |
| Résumé PDF | `public/documents/resume.pdf` |
| Static project images | `public/images/projects/` |

Course notes use Markdown frontmatter with a title, course code and order.
An optional file named `overview.md` supplies the course's overview page.
Project notes can set `showContents: true` to display a sidebar generated
from level-two headings. Markdown supports equations through KaTeX and
fenced code blocks.

Keep course codes and project slugs consistent with the data files so that
the Explore page can resolve references.

## Deployment

The current source uses root-relative navigation paths. Deploy it at the
root of a site. Configure the routes and base path first if the hosting
provider serves the site from a subdirectory.

Before publishing, verify the résumé, biography, contact URLs, project
images and documentation. Run the production build and preview the
output, then ensure the GitHub build check passes.

## Windows development notes

Windows Application Control may prevent the native Astro compiler from
loading. If this occurs specifically with compiler-binding version 0.6.0,
the WebAssembly fallback can be installed temporarily:

```sh
npm install --no-save --force @astrojs/compiler-binding-wasm32-wasi@0.6.0
npm run build
```

Confirm the installed compiler version before using this workaround.
The workaround may need to be repeated after a clean dependency
installation. Keep Windows security enabled.
