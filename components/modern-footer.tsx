import Link from 'next/link';
import { Mail, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BrandLogo, BrandWordmark, BRAND } from '@/components/brand-logo';

export function ModernFooter() {
  return (
    <footer className="w-full border-t border-white/10 bg-primary px-3 py-16 text-primary-foreground sm:px-4 md:px-5 lg:px-6 md:py-20">
      <div className="mx-auto w-full">
        <div className="mb-16 grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-6">
            <Link href="/" className="inline-flex w-fit items-center gap-3">
              <BrandLogo height={48} className="brightness-0 invert shrink-0" />
              <BrandWordmark tone="dark" />
            </Link>
            <p className="leading-relaxed text-white/80">
              Connecting talent with opportunity through smart job matching for
              public and private employers in Sto. Tomas.
            </p>
          </div>

          <div>
            <h4 className="mb-6 text-xs font-bold uppercase tracking-widest text-white">
              Quick Links
            </h4>
            <div className="flex flex-col gap-4">
              <Link href="/" className="text-white/80 transition-colors hover:text-accent">
                Home
              </Link>
              <Link href="/jobs" className="text-white/80 transition-colors hover:text-accent">
                Jobs
              </Link>
              <Link
                href="/companies"
                className="text-white/80 transition-colors hover:text-accent">
                Companies
              </Link>
              <Link href="/login" className="text-white/80 transition-colors hover:text-accent">
                Sign In
              </Link>
              <Link
                href="/privacy"
                className="text-white/80 transition-colors hover:text-accent">
                Privacy Policy
              </Link>
              <Link href="/terms" className="text-white/80 transition-colors hover:text-accent">
                Terms &amp; Conditions
              </Link>
            </div>
          </div>

          <div>
            <h4 className="mb-6 text-xs font-bold uppercase tracking-widest text-white">
              Contact Info
            </h4>
            <div className="flex flex-col gap-6 text-white/80">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0" />
                <span className="leading-relaxed">
                  City Hall Compound, Poblacion, City of Sto. Tomas, Batangas
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 shrink-0" />
                <span>PESO · Sto. Tomas</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="mb-6 text-xs font-bold uppercase tracking-widest text-white">
              Newsletter
            </h4>
            <p className="mb-6 leading-relaxed text-white/80">
              Stay updated with the latest job openings.
            </p>
            <div className="flex">
              <Input
                type="email"
                placeholder="Email"
                className="rounded-l-xl rounded-r-none border-white/20 bg-white/10 text-white placeholder:text-white/50 focus-visible:ring-accent"
              />
              <Button className="rounded-l-none rounded-r-xl bg-accent px-6 font-bold text-accent-foreground hover:brightness-105">
                Join
              </Button>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 pt-8 text-center text-sm text-white/60 md:text-left">
          <p>
            © {new Date().getFullYear()} {BRAND.name}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
