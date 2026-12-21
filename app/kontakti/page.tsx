import type { Metadata } from "next";
import { PageIntro } from "@/components/content/PageIntro";
import { ContactForm } from "@/components/forms/ContactForm";
import { Container } from "@/components/ui/Container";
import { FacebookIcon, InstagramIcon, TikTokIcon } from "@/components/ui/icons";
import { CONTACT, HOME } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { SITE, telHref } from "@/lib/site";

export const metadata: Metadata = {
  title: "Контакти",
  description: `Свържи се със Seraphè: ${SITE.phone}, ${SITE.email}.`,
  alternates: { canonical: "/kontakti" },
};

export default async function ContactPage() {
  const settings = await getSettings();
  const social = [
    { href: SITE.social.instagram, label: "Instagram", Icon: InstagramIcon },
    { href: SITE.social.facebook, label: "Facebook", Icon: FacebookIcon },
    { href: SITE.social.tiktok, label: "TikTok", Icon: TikTokIcon },
  ];

  return (
    <>
      <PageIntro eyebrow="Контакти" title={CONTACT.title} lead={HOME.storyCloser} />
      <Container className="grid gap-16 pb-24 md:pb-36 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-4">
          <dl className="space-y-8">
            <div>
              <dt className="eyebrow text-lavender-500">Телефон</dt>
              <dd className="mt-2">
                <a href={telHref(settings.contact_phone)} className="font-serif text-h3 text-plum-800 hover:text-gold-600">
                  {settings.contact_phone}
                </a>
              </dd>
            </div>
            <div>
              <dt className="eyebrow text-lavender-500">Имейл</dt>
              <dd className="mt-2">
                <a href={`mailto:${settings.contact_email}`} className="font-serif text-h3 text-plum-800 hover:text-gold-600">
                  {settings.contact_email}
                </a>
              </dd>
            </div>
            <div>
              <dt className="eyebrow text-lavender-500">Социални мрежи</dt>
              <dd className="mt-3">
                <ul className="space-y-1">
                  {social.map(({ href, label, Icon }) => (
                    <li key={label}>
                      <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-3 text-ink hover:text-plum-800">
                        <Icon size={20} className="text-gold-600" />
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
          <p className="mt-12 text-sm leading-relaxed text-ink-soft">
            {SITE.company.name}
            <br />
            ЕИК {SITE.company.eik}
            <br />
            {SITE.company.address}
          </p>
        </div>
        <div className="lg:col-span-7 lg:col-start-6">
          <ContactForm />
        </div>
      </Container>
    </>
  );
}
