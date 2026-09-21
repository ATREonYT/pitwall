"use client";
import NextLink from "next/link";
import { usePathname as useNextPathname, useRouter as useNextRouter } from "next/navigation";
import { forwardRef, type ComponentProps } from "react";
export { useSearchParams } from "next/navigation";
export function previewHref(href:string, preview:boolean) { return preview && (href==='/app'||href.startsWith('/app/')||href.startsWith('/app?')) ? href.replace(/^\/app/, '/preview') : href; }
/**
 * The static snapshot (scripts/make-snapshot.mjs) serves each screen as `workspace-<key>.html`.
 * Read such a location as the preview route it was captured from, so the page hydrates against
 * the same path the server rendered: the preview notice stays, the active item stays lit.
 */
const SNAPSHOT_PAGE = /(?:^|\/)workspace-([a-z0-9-]+)\.html$/;
export function routeOf(pathname: string): string {
  const page = SNAPSHOT_PAGE.exec(pathname)?.[1];
  if (!page) return pathname;
  if (page === "car-viewer") return "/preview/car";
  const version = /^version-([a-z0-9]+)$/.exec(page)?.[1];
  return version ? `/preview/car/v/${version}` : `/preview/${page}`;
}
function useRoute() { return routeOf(useNextPathname()); }
export function usePathname() {const path = useRoute().replace(/^\/preview(?=\/|$)/,'/app');return path === '/app' ? '/app/today' : path;}
export function usePreviewMode(){return useRoute().startsWith('/preview');}
export function useRouter(){const router=useNextRouter(),preview=usePreviewMode();return {...router,push:(href:string,options?:Parameters<typeof router.push>[1])=>router.push(previewHref(href,preview),options),replace:(href:string,options?:Parameters<typeof router.replace>[1])=>router.replace(previewHref(href,preview),options)};}
const WorkspaceLink=forwardRef<HTMLAnchorElement,ComponentProps<typeof NextLink>>(function WorkspaceLink({href,...props},ref){const preview=usePreviewMode();return <NextLink ref={ref} href={typeof href==='string'?previewHref(href,preview):href} {...props}/>;});
export default WorkspaceLink;
