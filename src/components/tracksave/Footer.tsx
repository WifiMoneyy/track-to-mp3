import { Link } from "@tanstack/react-router";

import { BRAND } from "@/config/brand";
import { Wordmark } from "./Navbar";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-border">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-5 py-8 sm:flex-row sm:items-center sm:justify-between">
        <Wordmark />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <Link to="/terms" className="transition-colors duration-150 hover:text-foreground">
            Terms
          </Link>
          <Link to="/privacy" className="transition-colors duration-150 hover:text-foreground">
            Privacy
          </Link>
          <Link to="/copyright" className="transition-colors duration-150 hover:text-foreground">
            Copyright
          </Link>
          <a
            href={`mailto:${BRAND.contactEmail}`}
            className="transition-colors duration-150 hover:text-foreground"
          >
            Contact
          </a>
        </div>
      </div>
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-5 pb-10 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} {BRAND.name}. Convert only media you own or have permission
          to use.
        </p>
        <p className="y2k-tag flex items-center gap-1.5 text-[10px]">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
          sys.status: online
        </p>
      </div>
    </footer>
  );
}
