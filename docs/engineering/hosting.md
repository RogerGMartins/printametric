# Hosting and references

## Hosting and later features

`vite build` produces `dist/`. Serve it via an ordinary static web server such as
Caddy or Nginx, with HTTPS and route fallback if client-side routes are introduced.
`vite preview` is for local testing, not production hosting. Select the server,
domain, and deployment mechanism when deployment is requested.

An ad-supported public site does not inherently require a backend. Keep ads out
of the editing controls, prevent layout shifts, and decide consent/privacy needs
when an ad provider is chosen. If search traffic matters at launch, serve useful
indexable landing/tool-description pages; a 3D canvas is not a content strategy.
Evaluate prerendering for those pages without moving geometry onto a server.

Accounts, paid entitlements, shared designs, or server rendering may later justify
an API and database. Keep payment secrets and entitlement enforcement server-side.
Choose that backend around an actual feature instead of adding Next.js, a database,
authentication, containers, and deployment infrastructure before they are needed.

## References checked

- Vite static deployment: https://vite.dev/guide/static-deploy.html
- Fiber installation: https://r3f.docs.pmnd.rs/getting-started/installation
- Fiber performance: https://r3f.docs.pmnd.rs/advanced/scaling-performance
- Three STL exporter: https://threejs.org/docs/#STLExporter
- Replicad: https://github.com/sgenoud/replicad
- OpenSCAD WASM: https://github.com/openscad/openscad-wasm
- OpenSCAD STEP proposal: https://github.com/openscad/openscad/wiki/Project:-Add-support-for-exporting-models-in-STEP-format
- OCCT licensing: https://dev.opencascade.org/resources/licensing
