import type { ReactNode } from "react";

export function Section({ title, description, actions, footer, children, id, flush }: {
  title: string; description?: ReactNode; actions?: ReactNode; footer?: ReactNode;
  children: ReactNode; id?: string; flush?: boolean;
}) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section className="section" aria-labelledby={headingId}>
      <div className="section__head">
        <div>
          <h2 id={headingId}>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        {actions}
      </div>
      {flush ? children : <div className="section__body">{children}</div>}
      {footer && <div className="section__foot">{footer}</div>}
    </section>
  );
}
