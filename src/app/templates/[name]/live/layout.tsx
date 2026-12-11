/** Templates render on their own here, with none of the site around them. */
export default function TemplateLiveLayout({ children }: LayoutProps<'/templates/[name]/live'>) {
  return children;
}
