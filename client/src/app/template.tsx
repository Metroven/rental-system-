/** Fades each new page in. Opacity only, so fixed buttons and sheets stay where they belong. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
