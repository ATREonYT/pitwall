"use client";
import NextLink from "next/link";
import { usePathname as useNextPathname, useRouter as useNextRouter } from "next/navigation";
import { forwardRef, type ComponentProps } from "react";
export { useSearchParams } from "next/navigation";
export function previewHref(href:string, preview:boolean) { return preview && (href==='/app'||href.startsWith('/app/')||href.startsWith('/app?')) ? href.replace(/^\/app/, '/preview') : href; }
export function usePathname() {const path = useNextPathname().replace(/^\/preview(?=\/|$)/,'/app');return path === '/app' ? '/app/today' : path;}
export function usePreviewMode(){return useNextPathname().startsWith('/preview');}
export function useRouter(){const router=useNextRouter(),preview=usePreviewMode();return {...router,push:(href:string,options?:Parameters<typeof router.push>[1])=>router.push(previewHref(href,preview),options),replace:(href:string,options?:Parameters<typeof router.replace>[1])=>router.replace(previewHref(href,preview),options)};}
const WorkspaceLink=forwardRef<HTMLAnchorElement,ComponentProps<typeof NextLink>>(function WorkspaceLink({href,...props},ref){const preview=usePreviewMode();return <NextLink ref={ref} href={typeof href==='string'?previewHref(href,preview):href} {...props}/>;});
export default WorkspaceLink;
