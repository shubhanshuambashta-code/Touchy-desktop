"use client";
import { CinematicFooter } from '@/components/ui/motion-footer';
export default function Demo({ onTry }: { onTry?: () => void }) { return <CinematicFooter placement="intro" onTry={onTry} />; }
