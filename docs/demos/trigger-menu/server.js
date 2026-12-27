const TAGS = [
  "accessibility",
  "animation",
  "billing",
  "calendar",
  "dark-mode",
  "documentation",
  "emails",
  "exports",
  "keyboard",
  "mobile",
  "onboarding",
  "performance",
  "search",
  "translations",
];

/** Stands in for a request: the tags that contain the text, after a while. */
export async function searchTags(query) {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return TAGS.filter((tag) => tag.includes(query.toLowerCase())).slice(0, 6);
}
