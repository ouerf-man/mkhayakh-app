import { bootLanguage } from './language';

// Imported first in app/_layout.tsx so `copy` and the theme direction are set before any screen module loads.
bootLanguage();
