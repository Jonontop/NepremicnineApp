import Script from 'next/script';
import { config } from '@fortawesome/fontawesome-svg-core';
import '@fortawesome/fontawesome-svg-core/styles.css';
import './globals.css';
import type { Metadata } from 'next';
import { Manrope, IBM_Plex_Mono } from 'next/font/google';
import { ThemeProvider } from './ThemeProvider';
import { LanguageProvider } from './LanguageContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

config.autoAddCss = false;

const manrope = Manrope({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-manrope',
});

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  display: 'swap',
  variable: '--font-plex-mono',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://smartnepremicnine.si'),
  title: {
    default: 'vesta.si - Nepremičninski oglasi v Sloveniji',
    template: '%s | vesta.si',
  },
  description:
    'Pametni agregator nepremičninskih oglasov v Sloveniji. Primerjajte prodajo in oddajo stanovanj, hiš ter poslovnih prostorov na enem mestu.',
  keywords: [
    'nepremičnine',
    'oglasi nepremičnin',
    'stanovanja Slovenija',
    'hiše Slovenija',
    'oddaja stanovanj',
    'prodaja nepremičnin',
  ],
  alternates: {
    canonical: '/',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="sl" className="scroll-smooth" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <Script id="image-fallback" strategy="beforeInteractive">
        {`
          document.addEventListener('error', function (event) {
            var img = event.target;
            if (!img || img.tagName !== 'IMG') return;
            if (img.getAttribute('data-fallback') === '1') return;
            img.setAttribute('data-fallback', '1');
            img.src = '/placeholder.svg';
          }, true);
        `}
      </Script>
        <Script id="theme-initializer" strategy="beforeInteractive">
        {`
          try {
            if (localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
              document.documentElement.classList.add('dark');
            } else {
              document.documentElement.classList.remove('dark');
            }
          } catch (_) {}
        `}
      </Script>
      </head>
      <body
        suppressHydrationWarning
        className={`${manrope.variable} ${plexMono.variable} min-h-screen flex flex-col bg-paper text-ink antialiased`}
      >
        <ThemeProvider>
          <LanguageProvider>
            <Navbar />

            <div className="grow">
              {children}
            </div>

            <Footer />
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
