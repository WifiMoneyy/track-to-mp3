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
      <div className="mx-auto max-w-5xl px-5 pb-10 text-xs text-muted-foreground">
        © {new Date().getFullYear()} {BRAND.name}. Convert only media you own or have permission to
        use.
      </div>
    </footer>
  );
}
