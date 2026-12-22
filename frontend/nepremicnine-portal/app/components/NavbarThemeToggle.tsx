"use client";

import { useTheme } from '../ThemeProvider';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSun, faMoon } from '@fortawesome/free-solid-svg-icons';

export default function NavbarThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      type="button"
      title={theme === 'dark' ? 'Preklopi na svetlo temo' : 'Preklopi na temno temo'}
      aria-label={theme === 'dark' ? 'Preklopi na svetlo temo' : 'Preklopi na temno temo'}
      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-line text-ink2 transition-colors hover:bg-raised hover:text-ink"
    >
      {theme === 'dark' ? (
        <FontAwesomeIcon icon={faSun} className="h-4 w-4" />
      ) : (
        <FontAwesomeIcon icon={faMoon} className="h-4 w-4" />
      )}
    </button>
  );
}
