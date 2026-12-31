'use client';
import { ReactNode } from 'react';
import InstallPrompt from '@/components/InstallPrompt';
import { AuthProvider } from '@/lib/auth';
import { LangProvider } from '@/lib/i18n';

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <LangProvider>
      <AuthProvider>
        {children}
        <InstallPrompt />
      </AuthProvider>
    </LangProvider>
  );
}
