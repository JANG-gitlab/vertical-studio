const services = ["design", "web", "automation"];
const slugs = { en: { automation: "automation" }, fr: { automation: "automatisation" } };
const root = import.meta.env.BASE_URL.replace(/\/$/, "");
const prefix = { en: root, fr: `${root}/fr` };

export const filePath = (name) => `${root}/${name}`;
export const homePath = (lang) => `${prefix[lang]}/`;
export const contactPath = (lang) => `${prefix[lang]}/contact/`;
export const serviceSlug = (lang, service) => slugs[lang][service] ?? service;
export const servicePath = (lang, service) => `${prefix[lang]}/services/${serviceSlug(lang, service)}/`;
export const servicePages = (lang) =>
  services.map((service) => ({ params: { slug: serviceSlug(lang, service) }, props: { service } }));
export const nextService = (service) => services[(services.indexOf(service) + 1) % services.length];
