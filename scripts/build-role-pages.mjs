import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(resolve(root, 'data/portfolio.json'), 'utf8'));
const rootHtml = readFileSync(resolve(root, 'index.html'), 'utf8');
const baseUrl = 'https://andikapramudityaa.github.io';

const esc = (value = '') =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const mustMatch = (source, pattern, label) => {
  const match = source.match(pattern);
  if (!match) throw new Error(`Could not extract ${label} from index.html`);
  return match[0];
};

const extractOne = (pattern, label) => mustMatch(rootHtml, pattern, label);

const skip = extractOne(/<a class="skip"[\s\S]*?<\/a>/, 'skip link');
const header = extractOne(/<header class="site-header">[\s\S]*?<\/header>/, 'header');
const footer = extractOne(/<footer class="site-footer">[\s\S]*?<\/footer>/, 'footer');
const dialog = extractOne(/<dialog class="lightbox"[\s\S]*?<\/dialog>/, 'lightbox');
const headScript = extractOne(/<script>\s*document\.documentElement\.classList\.add\('js'\);[\s\S]*?<\/script>/, 'head script');
const heroSource = extractOne(/<section id="about" class="hero"[\s\S]*?<\/section>/, 'hero section');
const projectsSource = extractOne(/<section id="projects"[\s\S]*?<\/section>/, 'projects section');
const contactSource = extractOne(/<section id="contact"[\s\S]*?<\/section>/, 'contact section');

const rootRelativeUrls = (html) => html.replace(/\b(src|href)="assets\//g, '$1="/assets/');

const setFieldText = (section, field, text, label) => {
  const pattern = new RegExp(`(<(?:h2|p|span)\\b[^>]*data-field="${field}"[^>]*>)[\\s\\S]*?(<\\/(?:h2|p|span)>)`);
  if (!pattern.test(section)) throw new Error(`Could not find data-field="${field}" in ${label}`);
  return section.replace(pattern, (_, open, close) => `${open}${esc(text)}${close}`);
};

const makeScopeRow = (item) => `              <div class="scope-row">
                <dt>${esc(item.title)}</dt>
                <dd>${esc(item.detail)}</dd>
                <dd class="scope-row__domain">${esc(item.domain)}</dd>
              </div>`;

const makeRolesSection = (idData, roleMeta, idRole) => {
  const discipline = idData.disciplines.find((entry) => entry.id === roleMeta.role);
  if (!discipline) throw new Error(`Missing discipline ${roleMeta.role}`);
  return `    <section id="roles" class="section-roles" tabindex="-1">
      <div class="container">
        <div class="section-head" data-reveal style="--i: 0">
          <h2 data-field="roles-heading">${esc(idRole.rolesHeading)}</h2>
          <p class="lead section-head__lead" data-field="roles-lead">${esc(idRole.rolesLead)}</p>
        </div>

        <div data-reveal style="--i: 1">
          <section id="panel-${roleMeta.role}">
            <dl class="scope-list">
${discipline.items.map(makeScopeRow).join('\n')}
            </dl>
          </section>
        </div>

        <a class="archive-link role-back" href="/"><span data-i18n="backToPortfolio">${esc(idData.ui.backToPortfolio)}</span> <span aria-hidden="true">↗</span></a>
      </div>
    </section>`;
};

const makeHero = (idData, cvKey, idRole) => {
  const resumeHref = `/${data.shared.cvs[cvKey]}`;
  let hero = rootRelativeUrls(heroSource);
  hero = setFieldText(hero, 'intro', idRole.hero, 'hero');
  const resumePattern = /<a class="btn btn--primary" href="#contact-resume" data-field="resume-link">[^<]*<\/a>/;
  if (!resumePattern.test(hero)) throw new Error('Could not find hero resume link');
  hero = hero.replace(
    resumePattern,
    `<a class="btn btn--primary" href="${esc(resumeHref)}" target="_blank" rel="noopener noreferrer" data-field="resume-link">${esc(idData.profile.resumeLabel)}</a>`
  );
  return hero;
};

const getArticle = (id) => {
  const pattern = new RegExp(`<article class="case-card[^"]*"[^>]*id="case-${id}"[\\s\\S]*?<\\/article>`);
  return mustMatch(projectsSource, pattern, `project card ${id}`);
};

const makeProjects = (slug, roleMeta, idRole) => {
  if (slug === 'software-engineer') {
    let section = rootRelativeUrls(projectsSource);
    section = setFieldText(section, 'projects-heading', idRole.projectsHeading, 'projects');
    section = setFieldText(section, 'projects-lead', idRole.projectsLead, 'projects');
    return section;
  }

  const cards = roleMeta.projects
    .map((id) => {
      const copy = idRole.projectCopy?.[id];
      if (!copy) return rootRelativeUrls(getArticle(id));
      let article = rootRelativeUrls(getArticle(id));
      if (copy.summary) {
        const summaryPattern = /<p class="case-card__summary">[\s\S]*?<\/p>/;
        if (!summaryPattern.test(article)) throw new Error(`Missing summary in card ${id}`);
        article = article.replace(summaryPattern, `<p class="case-card__summary">${esc(copy.summary)}</p>`);
      }
      if (Array.isArray(copy.stack)) {
        const stackPattern = /<p class="case-card__stack">[\s\S]*?<\/p>/;
        if (!stackPattern.test(article)) throw new Error(`Missing stack in card ${id}`);
        article = article.replace(stackPattern, `<p class="case-card__stack">${esc(copy.stack.join(' · '))}</p>`);
      }
      return article;
    })
    .join('\n\n');

  return `    <section id="projects" class="section-projects section-projects--cards-only" tabindex="-1">
      <div class="container">
        <div class="section-head" data-reveal style="--i: 0">
          <h2 data-field="projects-heading">${esc(idRole.projectsHeading)}</h2>
          <p class="lead section-head__lead" data-field="projects-lead">${esc(idRole.projectsLead)}</p>
        </div>

        <div class="case-grid case-grid--two" data-field="case-grid" data-reveal style="--i: 1">
${cards}
        </div>
      </div>
    </section>`;
};

const makeContact = (roleMeta, idData, idRole) => {
  let section = rootRelativeUrls(contactSource);
  section = setFieldText(section, 'contact-headline', idRole.contactHeadline, 'contact');
  section = setFieldText(section, 'contact-lead', idRole.contactLead, 'contact');

  const cvKey = roleMeta.cv;
  const otherCvLinks = new RegExp(`\\s*<a\\b[^>]*data-cv="(?!${cvKey}")[^"]*"[^>]*>[\\s\\S]*?<\\/a>`, 'g');
  section = section.replace(otherCvLinks, '');

  const summaryPattern = /(<p class="contact-row__value" data-field="cv-summary">)[\s\S]*?(<\/p>)/;
  if (!summaryPattern.test(section)) throw new Error('Missing cv-summary in contact');
  section = section.replace(summaryPattern, (_, open, close) => `${open}${esc(idData.ui.resumeFormat)}${close}`);
  return section;
};

const makeHead = (slug, idRole) => {
  const title = `${idRole.title} | ${data.shared.name}`;
  const canonical = `${baseUrl}/${slug}/`;
  return `  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(idRole.metaDescription)}">
  <link rel="canonical" href="${esc(canonical)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(idRole.metaDescription)}">
  <meta property="og:url" content="${esc(canonical)}">
  ${headScript}
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Mono:wght@400;500&family=Host+Grotesk:wght@400;500&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/styles.css">`;
};

const idData = data.translations.id;
const outputs = [];
for (const [slug, roleMeta] of Object.entries(data.shared.roleViews)) {
  const idRole = idData.roleViews?.[slug];
  if (!idRole) throw new Error(`Missing role view content for ${slug}`);
  const html = `<!DOCTYPE html>
<html lang="id" data-base="/" data-role-view="${esc(slug)}">
<head>
${makeHead(slug, idRole)}
</head>
<body>
  ${skip}

  ${header}

  <main>
${makeHero(idData, roleMeta.cv, idRole)}

${makeRolesSection(idData, roleMeta, idRole)}

${makeProjects(slug, roleMeta, idRole)}

${makeContact(roleMeta, idData, idRole)}
  </main>

  ${footer}

  ${dialog}
  <script src="/js/app.js" defer></script>
</body>
</html>
`;
  const dir = resolve(root, slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, 'index.html'), html);
  outputs.push(`${slug}/index.html`);
}
console.log(`Built ${outputs.length} role pages: ${outputs.join(', ')}`);
