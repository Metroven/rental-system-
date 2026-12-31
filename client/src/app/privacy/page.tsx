'use client';
import Link from 'next/link';
import AppHeader from '@/components/AppHeader';
import { useLang } from '@/lib/i18n';

// Fill these in before relying on this policy.
const OPERATOR = '[Name of the person or business running Dalali Rentals]';
const CONTACT = '[privacy email and phone number]';
const UPDATED = '26 December 2026';

type Section = [string, string[]];

const en: Section[] = [
  ['Who we are', [`Dalali Rentals is run by ${OPERATOR}, who is responsible for your personal data under the Personal Data Protection Act, 2022 of Tanzania. Contact: ${CONTACT}.`]],
  ['What we collect', [
    'Account details: name, email, phone number, password (stored only in scrambled form), account type and profile photo.',
    'Listings: house photos, description, price, address and map location.',
    'Activity: saved houses, messages and contact taps sent to owners, and booking requests with their dates.',
    'Messages you send and receive in the app. Only the people in a conversation can read it in the app; the operator’s technical team can access the database.',
    'Reports you make about listings, and repair requests with their photos.',
    'Rent records: lease dates, rent amount and payments entered by the owner.',
    'Technical data needed to run the service, such as your IP address and a login cookie. Your language choice is kept on your device.',
  ]],
  ['Why we use it', ['To run your account, show listings, connect tenants with owners, handle booking requests, and prevent fraud and abuse. We rely on your consent and on what is needed to provide the service you ask for. We do not sell your data or use it for advertising.']],
  ['Who can see it', [
    'Listings are public. An owner’s phone number is shown only to logged-in users.',
    'When you contact an owner or request a booking, the owner sees your name, phone number and email.',
    'Our administrators can see accounts and listings. We share data with authorities only when the law requires it.',
  ]],
  ['Service providers and transfers outside Tanzania', ['We use Vercel (website), Railway (server), Neon (database), Cloudinary (photos), Google Maps (maps) and, if email alerts are on, Resend (email). These companies may store or process your data outside Tanzania.']],
  ['How long we keep it', ['We keep your data while your account is open. You can delete your account from your profile page. When you ask us to delete your account, we delete it unless the law requires us to keep some records, or they are needed to deal with a fraud report or dispute.']],
  ['Security', ['We use encrypted connections, scrambled passwords and access limits. No system is completely secure. If a breach affects your data, we will act and report it as the law requires.']],
  ['Your rights', [
    'You may ask to see your data, correct it or delete it; withdraw consent; ask us to stop processing that causes you harm; object to direct marketing; and object to decisions made only by automated means.',
    `To use these rights, contact ${CONTACT}.`,
    'You may also complain to the Personal Data Protection Commission (PDPC), P.O. Box 1105, Dodoma, helpdesk@pdpc.go.tz.',
  ]],
  ['Children', ['Dalali Rentals is for people aged 18 and over.']],
  ['Changes', ['We will update this page when our practices change and show the new date.']],
];

const sw: Section[] = [
  ['Sisi ni nani', [`Dalali Rentals inaendeshwa na ${OPERATOR}, ambaye anawajibika kwa taarifa zako binafsi chini ya Sheria ya Ulinzi wa Taarifa Binafsi ya Tanzania ya mwaka 2022. Mawasiliano: ${CONTACT}.`]],
  ['Taarifa tunazokusanya', [
    'Taarifa za akaunti: jina, barua pepe, namba ya simu, nenosiri (huhifadhiwa likiwa limefichwa), aina ya akaunti na picha yako.',
    'Matangazo: picha za nyumba, maelezo, bei, anwani na mahali kwenye ramani.',
    'Matumizi: nyumba ulizohifadhi, ujumbe na mawasiliano na wamiliki, na maombi ya kupanga pamoja na tarehe.',
    'Ujumbe unaotuma na kupokea ndani ya programu. Ndani ya programu ni wahusika wa mazungumzo pekee wanaousoma; timu ya kiufundi ya mwendeshaji inaweza kufikia hifadhidata.',
    'Taarifa unazotoa kuhusu matangazo, na maombi ya matengenezo pamoja na picha zake.',
    'Kumbukumbu za kodi: tarehe za mkataba, kiasi cha kodi na malipo yaliyoingizwa na mmiliki.',
    'Taarifa za kiufundi zinazohitajika kuendesha huduma, kama anwani ya IP na cookie ya kuingia. Lugha uliyochagua huhifadhiwa kwenye kifaa chako.',
  ]],
  ['Kwa nini tunazitumia', ['Kuendesha akaunti yako, kuonyesha matangazo, kuunganisha wapangaji na wamiliki, kushughulikia maombi na kuzuia ulaghai. Tunategemea ridhaa yako na yale yanayohitajika kukupa huduma unayoomba. Hatuuzi taarifa zako wala kuzitumia kwa matangazo ya biashara.']],
  ['Nani anaweza kuziona', [
    'Matangazo yanaonekana na watu wote. Namba ya simu ya mmiliki inaonekana kwa walioingia tu.',
    'Ukiwasiliana na mmiliki au kuomba kupanga, mmiliki ataona jina, namba ya simu na barua pepe yako.',
    'Wasimamizi wetu wanaweza kuona akaunti na matangazo. Tunatoa taarifa kwa mamlaka pale tu sheria inapotaka.',
  ]],
  ['Watoa huduma na uhamishaji nje ya Tanzania', ['Tunatumia Vercel (tovuti), Railway (seva), Neon (hifadhidata), Cloudinary (picha), Google Maps (ramani) na, kama arifa za barua pepe zimewashwa, Resend (barua pepe). Kampuni hizi zinaweza kuhifadhi au kuchakata taarifa zako nje ya Tanzania.']],
  ['Tunazihifadhi kwa muda gani', ['Tunazihifadhi wakati akaunti yako iko wazi. Unaweza kufuta akaunti yako kwenye ukurasa wa wasifu. Ukiomba kufuta akaunti, tutazifuta isipokuwa sheria inapotaka tuhifadhi baadhi ya kumbukumbu, au zinahitajika kushughulikia taarifa ya ulaghai au mgogoro.']],
  ['Usalama', ['Tunatumia miunganisho iliyosimbwa, nenosiri zilizofichwa na udhibiti wa ufikiaji. Hakuna mfumo ulio salama kabisa. Uvunjaji wa usalama ukiathiri taarifa zako, tutachukua hatua na kutoa taarifa kama sheria inavyotaka.']],
  ['Haki zako', [
    'Unaweza kuomba kuona, kusahihisha au kufuta taarifa zako; kuondoa ridhaa; kuomba tusitishe uchakataji unaokudhuru; kukataa matangazo ya moja kwa moja; na kupinga maamuzi yanayofanywa na mfumo peke yake.',
    `Kutumia haki hizi, wasiliana na ${CONTACT}.`,
    'Unaweza pia kulalamika kwa Tume ya Ulinzi wa Taarifa Binafsi (PDPC), S.L.P. 1105, Dodoma, helpdesk@pdpc.go.tz.',
  ]],
  ['Watoto', ['Dalali Rentals ni kwa watu wenye miaka 18 au zaidi.']],
  ['Mabadiliko', ['Tutasasisha ukurasa huu taratibu zetu zikibadilika na kuonyesha tarehe mpya.']],
];

export default function PrivacyPage() {
  const { t, lang } = useLang();
  return (
    <main className="mx-auto max-w-2xl px-5 pt-4">
      <AppHeader />
      <h1 className="mt-8 text-4xl font-semibold">{t('privacy')}</h1>
      <p className="mt-2 text-sm text-neutral-500">{UPDATED}</p>
      <div className="mt-6 space-y-6 rounded-3xl bg-white p-6">
        {(lang === 'sw' ? sw : en).map(([title, paragraphs]) => (
          <section key={title}>
            <h2 className="text-lg font-semibold">{title}</h2>
            {paragraphs.map((p) => <p key={p} className="mt-2 text-sm leading-relaxed text-neutral-700">{p}</p>)}
          </section>
        ))}
      </div>
      <Link href="/" className="mt-6 block text-center text-sm underline">{t('home')}</Link>
    </main>
  );
}
