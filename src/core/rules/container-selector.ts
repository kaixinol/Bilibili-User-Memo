export function expandContainer(container?: string | string[]): string[] {
  return container ? (Array.isArray(container) ? container : [container]) : [];
}

export function containerSelectorList(container?: string | string[]): string {
  return expandContainer(container).join(", ");
}
