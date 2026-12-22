"use client";

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronDown, faBars, faTimes } from '@fortawesome/free-solid-svg-icons';
import NavbarThemeToggle from './NavbarThemeToggle';
import { useLanguage } from '../LanguageContext';

export default function Navbar() {
  const { language, setLanguage } = useLanguage();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleLanguage = () => {
    setLanguage(language === 'sl' ? 'en' : 'sl');
  };

  const translations = {
    sl: {
      home: 'Domov',
      realestate: 'Nepremičnine',
      offers: 'Ponudba nepremičnin',
      newbuilds: 'Novogradnje',
      about: 'O projektu',
      faq: 'FAQ',
      all: 'Vsi oglasi',
      stanovanje: 'Stanovanja',
      hisa: 'Hiše',
      poslovni: 'Poslovni prostori',
      vikend: 'Vikendi',
      zemljisce: 'Zemljišča',
      langLabel: 'English',
      langShort: 'EN',
      menu: 'Meni',
    },
    en: {
      home: 'Home',
      realestate: 'Real Estate',
      offers: 'Property Offers',
      newbuilds: 'New Builds',
      about: 'About Us',
      faq: 'FAQ',
      all: 'All Listings',
      stanovanje: 'Apartments',
      hisa: 'Houses',
      poslovni: 'Commercial Units',
      vikend: 'Weekend Houses',
      zemljisce: 'Lands',
      langLabel: 'Slovenščina',
      langShort: 'SL',
      menu: 'Menu',
    }
  };

  const t = translations[language];

  const offerLinks = [
    { href: '/search', label: t.all },
    { href: '/search?type=stanovanje', label: t.stanovanje },
    { href: '/search?type=hisa', label: t.hisa },
    { href: '/search?type=poslovni', label: t.poslovni },
    { href: '/search?type=zemljisce', label: t.zemljisce },
    { href: '/search?type=vikend', label: t.vikend },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-line bg-paper">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-6 lg:px-8">

        <Link href="/" className="flex items-center gap-2.5 text-[17px] font-semibold tracking-tight text-ink">
          <span aria-hidden="true" className="flex h-4 w-4 items-center justify-center border border-accent-bright">
            <span className="h-1.5 w-1.5 bg-accent-bright" />
          </span>
          <span>vesta<span className="text-accent">.si</span></span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden md:flex items-center gap-1 text-[13px] font-medium text-ink2">
          <Link href="/" className="rounded-md px-3 py-2 transition-colors hover:bg-raised hover:text-ink">
            {t.home}
          </Link>

          <Link href="/search" className="rounded-md px-3 py-2 transition-colors hover:bg-raised hover:text-ink">
            {t.realestate}
          </Link>

          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              aria-expanded={dropdownOpen}
              className={`flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-2 transition-colors hover:bg-raised hover:text-ink ${dropdownOpen ? 'bg-raised text-ink' : ''}`}
            >
              {t.offers}
              <FontAwesomeIcon icon={faChevronDown} className={`text-[10px] transition-transform duration-150 ${dropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {dropdownOpen && (
              <div className="menu-in absolute left-0 z-50 mt-2 w-56 rounded-[10px] border border-line bg-surface p-1.5">
                {offerLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDropdownOpen(false)}
                    className="block rounded-md px-3 py-2 text-[13px] text-ink2 transition-colors hover:bg-raised hover:text-ink"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link href="/search?filter=novogradnje" className="rounded-md px-3 py-2 transition-colors hover:bg-raised hover:text-ink">
            {t.newbuilds}
          </Link>

          <Link href="/about" className="rounded-md px-3 py-2 transition-colors hover:bg-raised hover:text-ink">
            {t.about}
          </Link>

          <Link href="/faq" className="rounded-md px-3 py-2 transition-colors hover:bg-raised hover:text-ink">
            {t.faq}
          </Link>
        </nav>

        {/* Right side: theme toggle + language button + mobile hamburger */}
        <div className="flex items-center gap-2">
          <NavbarThemeToggle />

          <button
            onClick={toggleLanguage}
            title={t.langLabel}
            aria-label={t.langLabel}
            className="h-9 cursor-pointer rounded-lg border border-line px-3 text-[12px] font-medium text-ink2 transition-colors hover:bg-raised hover:text-ink"
          >
            {t.langShort}
          </button>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={t.menu}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-line text-ink2 transition-colors hover:bg-raised hover:text-ink md:hidden"
          >
            <FontAwesomeIcon icon={mobileMenuOpen ? faTimes : faBars} className="h-4 w-4" />
          </button>
        </div>

      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="menu-in flex flex-col gap-1 border-t border-line bg-paper px-6 py-4 text-sm text-ink2 md:hidden">
          <Link href="/" onClick={() => setMobileMenuOpen(false)} className="rounded-md px-2 py-2 transition-colors hover:bg-raised hover:text-ink">{t.home}</Link>
          <Link href="/search" onClick={() => setMobileMenuOpen(false)} className="rounded-md px-2 py-2 transition-colors hover:bg-raised hover:text-ink">{t.realestate}</Link>

          <div className="flex flex-col">
            <span className="px-2 pb-1 pt-2 text-[12px] text-ink3">{t.offers}</span>
            {offerLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-md px-4 py-2 text-[13px] transition-colors hover:bg-raised hover:text-ink"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <Link href="/search?filter=novogradnje" onClick={() => setMobileMenuOpen(false)} className="rounded-md px-2 py-2 transition-colors hover:bg-raised hover:text-ink">{t.newbuilds}</Link>
          <Link href="/about" onClick={() => setMobileMenuOpen(false)} className="rounded-md px-2 py-2 transition-colors hover:bg-raised hover:text-ink">{t.about}</Link>
          <Link href="/faq" onClick={() => setMobileMenuOpen(false)} className="rounded-md px-2 py-2 transition-colors hover:bg-raised hover:text-ink">{t.faq}</Link>
        </div>
      )}
    </header>
  );
}
