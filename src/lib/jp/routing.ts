export const studyOrigin = new URL(
  process.env.NEXT_PUBLIC_JP_STUDY_URL || "https://jlpt.triandii.my.id"
).origin;

export function hasJpPrefix(path: string) {
  return path === "/jp" || path.startsWith("/jp/");
}

export function publicStudyPath(path: string) {
  return path.replace(/^\/jp(?=\/|$)/, "") || "/";
}
