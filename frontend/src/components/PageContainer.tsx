import { ReactNode } from 'react';

export interface PageContainerProps {
  title?: string;
  description?: string;
  children: ReactNode;
}

export function PageContainer({ title, description, children }: PageContainerProps) {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {title || description ? (
        <header className="mb-8 border-b border-ink/10 pb-6">
          {title ? (
            <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{title}</h1>
          ) : null}
          {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{description}</p> : null}
        </header>
      ) : null}
      {children}
    </section>
  );
}
