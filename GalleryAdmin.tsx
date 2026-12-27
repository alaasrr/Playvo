"use client";
import { useAdmin } from "./context";
import { PhotoGrid } from "./Photos";
import { Panel, Title } from "./ui";

export const GalleryAdmin = () => <><Title>{useAdmin().t.nav.gallery}</Title><Panel><PhotoGrid /></Panel></>;
