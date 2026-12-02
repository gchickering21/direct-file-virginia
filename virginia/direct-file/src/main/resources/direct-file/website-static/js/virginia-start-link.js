// "Back to the start page", on every screen of a demo household's walk-through.
//
// The start page (resources/start/) is a static page outside the flow, so once a visitor picks a
// household there is no way back to it but the browser's Back button, many screens later. This puts
// one link at the top of every page, federal and Virginia, for as long as the session is a demo: the
// demo link (virginia-demo-link.js) leaves `virginia:demo` in sessionStorage when it loads a
// household, and nothing shows without it, so a page reached any other way is what it always was.
//
// The link's words are rendered per language into <template id="va-start-link"> by
// fragments/js-templates.html (virginia.ui.back-to-start); its address is worked out from this
// script's own, so it is right under any host's prefix. The household stays loaded: picking another
// on the start page replaces it. Presentation only; it writes no fact.
const template = document.getElementById('va-start-link')
const main = document.querySelector('main')
let demo = null
try { demo = sessionStorage.getItem('virginia:demo') } catch { /* storage blocked: no link */ }

if (demo && template && main && !main.querySelector('.va-start')) {
  const row = document.createElement('p')
  row.className = 'va-start'
  row.append(template.content.cloneNode(true))
  const link = row.querySelector('a')
  // The script is served at <base>/resources/js/, the start page at <base>/resources/start/.
  if (link) {
    // The path alone, not the full address: the stylesheet marks an href that starts with http as a
    // link to another site.
    link.setAttribute('href', new URL('../start/', import.meta.url).pathname)
    // After the page's <h1> when there is one, so the heading stays the first thing in <main>.
    const h1 = main.querySelector(':scope > h1')
    if (h1) h1.after(row); else main.prepend(row)
  }
}
