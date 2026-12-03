export function readCookie(header: string | undefined, name: string) {
  const prefix = name + "=";
  return header?.split(";").map(part => part.trim()).find(part => part.startsWith(prefix))?.slice(prefix.length) || null;
}
