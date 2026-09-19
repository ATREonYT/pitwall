import { Suspense, type ReactNode } from "react";
import { PreviewShell } from "@/components/preview/preview-shell";
export default function Layout({children}:{children:ReactNode}){return <Suspense><PreviewShell>{children}</PreviewShell></Suspense>;}
