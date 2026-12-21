import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { FacebookIcon, InstagramIcon, TikTokIcon } from "@/components/ui/icons";
import { getCategoryTree } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { LEGAL_PAGES, NAV_PAGES, SITE, telHref } from "@/lib/site";
import { Logo } from "./Logo";

const SOCIAL = [
  { href: SITE.social.instagram, label: "Instagram", Icon: InstagramIcon },
  { href: SITE.social.facebook, label: "Facebook", Icon: FacebookIcon },
  { href: SITE.social.tiktok, label: "TikTok", Icon: TikTokIcon },
] as const;

function FooterHeading({ children }: { children: string }) {
  return <h2 className="eyebrow mb-5 font-sans text-gold-300">{children}</h2>;
}

const linkClass = "inline-flex min-h-10 items-center text-cream-100/75 transition-colors hover:text-cream-100";

export async function Footer() {
  const [tree, settings] = await Promise.all([getCategoryTree(), getSettings()]);
  const year = new Date().getFullYear();

  return (
    <footer className="bg-plum-900 text-cream-100">
      <Container className="pt-20 pb-10 lg:pt-28">
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <Logo className="w-44" />
            <p className="mt-7 font-serif text-2xl text-gold-200 italic">{SITE.tagline}</p>
            <ul className="mt-8 flex gap-2" aria-label="Социални мрежи">
              {SOCIAL.map(({ href, label, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Seraphè в ${label}`}
                    className="-ml-2.5 inline-flex size-11 items-center justify-center text-cream-100/80 transition-colors hover:text-gold-300"
                  >
                    <Icon size={20} />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <nav aria-label="Бижута" className="lg:col-span-2 lg:col-start-6">
            <FooterHeading>Бижута</FooterHeading>
            <ul>
              <li>
                <Link href="/bizhuta" className={linkClass}>
                  Всички бижута
                </Link>
              </li>
              {tree.map((c) => (
                <li key={c.slug}>
                  <Link href={`/bizhuta/${c.slug}`} className={linkClass}>
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Seraphè" className="lg:col-span-2">
            <FooterHeading>Seraphè</FooterHeading>
            <ul>
              {NAV_PAGES.map((p) => (
                <li key={p.href}>
                  <Link href={p.href} className={linkClass}>
                    {p.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="lg:col-span-3">
            <FooterHeading>Контакти</FooterHeading>
            <ul>
              <li>
                <a href={telHref(settings.contact_phone)} className={linkClass}>
                  {settings.contact_phone}
                </a>
              </li>
              <li>
                <a href={`mailto:${settings.contact_email}`} className={linkClass}>
                  {settings.contact_email}
                </a>
              </li>
            </ul>
            <p className="mt-5 text-sm leading-relaxed text-cream-100/60">
              Наложен платеж · доставка с Еконт
              <br />
              Изработка и изпращане {SITE.makingTime}
            </p>
          </div>
        </div>

        <div className="gold-rule mt-20 opacity-40" aria-hidden="true" />

        <div className="mt-8 flex flex-col gap-6 text-[0.8125rem] text-cream-100/55 lg:flex-row lg:items-start lg:justify-between">
          <nav aria-label="Правна информация">
            <ul className="flex flex-wrap gap-x-6 gap-y-1">
              {LEGAL_PAGES.map((p) => (
                <li key={p.href}>
                  <Link href={p.href} className="inline-flex min-h-10 items-center transition-colors hover:text-cream-100">
                    {p.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <p className="leading-relaxed lg:text-right">
            © {year} Seraphè · {SITE.company.name}, ЕИК {SITE.company.eik}
            <br />
            {SITE.company.address}
          </p>
        </div>
      </Container>
    </footer>
  );
}
