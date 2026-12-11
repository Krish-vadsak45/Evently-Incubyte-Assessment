import { ReactNode } from 'react';

export interface PageContainerProps {
  title?: string;
  description?: string;
  children: ReactNode;
}

export function PageContainer({ title, description, children }: PageContainerProps) {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {title || description ? (
        <header className="mb-6">
          {title ? (
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h1>
          ) : null}
          {description ? <p className="mt-1.5 text-sm text-ink/70">{description}</p> : null}
        </header>
      ) : null}
      {children}
    </section>
  );
}
