export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export function mergeBaseClass<TState>(
  base: string,
  className?: string | ((state: TState) => string | undefined),
): string | ((state: TState) => string) {
  if (typeof className === 'function') {
    return (state: TState) => cn(base, className(state));
  }
  return cn(base, className);
}
