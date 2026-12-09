export function Note({ title, edit }: { title: string; edit?: Record<string, unknown> }) {
  return <h1 {...edit}>{title}</h1>;
}
