import { useEffect, useState } from "react";
import { Palette, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type ThemeId =
  | "indigo"
  | "emerald"
  | "amber"
  | "mint"
  | "aurora"
  | "crimson";

export const THEMES: { id: ThemeId; label: string; swatches: string[] }[] = [
  { id: "indigo", label: "Midnight Indigo", swatches: ["#0a0a1a", "#141432", "#4f46e5", "#a5b4fc"] },
  { id: "emerald", label: "Emerald Prestige", swatches: ["#064e3b", "#0d7a5f", "#c9a84c", "#f5f0e0"] },
  { id: "amber", label: "Navy + Amber", swatches: ["#0f1b3d", "#1e3a5f", "#f59e0b", "#fde68a"] },
  { id: "mint", label: "Neon Mint on Ink", swatches: ["#0d1b2a", "#1b4332", "#2dd4a8", "#73ffb8"] },
  { id: "aurora", label: "Aurora Glass", swatches: ["#1a1a2e", "#16213e", "#a78bfa", "#4ade80"] },
  { id: "crimson", label: "Charcoal + Ember", swatches: ["#1a1a1a", "#2d2d2d", "#e85d3a", "#f4a582"] },
];

const STORAGE_KEY = "pl-theme";
const CLASS_PREFIX = "theme-";
const DEFAULT: ThemeId = "indigo";

export function applyTheme(id: ThemeId) {
  const root = document.documentElement;
  THEMES.forEach((t) => root.classList.remove(CLASS_PREFIX + t.id));
  root.classList.add(CLASS_PREFIX + id);
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {}
}

export function getStoredTheme(): ThemeId {
  try {
    const v = localStorage.getItem(STORAGE_KEY) as ThemeId | null;
    if (v && THEMES.some((t) => t.id === v)) return v;
  } catch {}
  return DEFAULT;
}

export function ThemeSwitcher() {
  const [theme, setTheme] = useState<ThemeId>(DEFAULT);

  useEffect(() => {
    const t = getStoredTheme();
    setTheme(t);
    applyTheme(t);
  }, []);

  const pick = (id: ThemeId) => {
    setTheme(id);
    applyTheme(id);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Change theme">
          <Palette className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Color palette</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {THEMES.map((t) => (
          <DropdownMenuItem
            key={t.id}
            onClick={() => pick(t.id)}
            className="flex items-center gap-2 cursor-pointer"
          >
            <div className="flex gap-0.5">
              {t.swatches.map((c) => (
                <span
                  key={c}
                  className="h-4 w-1.5 rounded-sm border border-black/10"
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <span className="flex-1 text-sm">{t.label}</span>
            {theme === t.id && <Check className="h-3.5 w-3.5" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Inline script string to apply theme before hydration to avoid FOUC. */
export const themeBootstrapScript = `(function(){try{var t=localStorage.getItem('${STORAGE_KEY}')||'${DEFAULT}';document.documentElement.classList.add('${CLASS_PREFIX}'+t);}catch(e){document.documentElement.classList.add('${CLASS_PREFIX}${DEFAULT}');}})();`;
