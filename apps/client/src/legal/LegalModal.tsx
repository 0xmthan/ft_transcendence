import Modal from '../ui/Modal.tsx';
import { LEGAL_DOCUMENTS } from './legalContent.ts';
import type { LegalPage } from './useLegalPage.ts';

export default function LegalModal({ page, onClose }: { page: LegalPage; onClose: () => void }) {
  const doc = LEGAL_DOCUMENTS[page];
  return (
    <Modal title={doc.title} onClose={onClose}>
      <div className="space-y-6 text-body leading-relaxed text-snow/75 select-text">
        <div className="space-y-2 border-b border-snow/10 pb-4">
          <p className="text-caption tracking-wider text-snow/60 uppercase">Last updated: {doc.updatedAt}</p>
          <p>{doc.intro}</p>
        </div>
        {doc.sections.map((section) => (
          <section key={section.heading} className="space-y-2">
            <h3 className="font-display text-body font-semibold tracking-label text-snow uppercase">
              {section.heading}
            </h3>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            {section.items !== undefined && (
              <ul className="list-disc space-y-1.5 pl-5 text-snow/70">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </Modal>
  );
}

function LegalLink({
  page,
  onOpen,
  className,
}: {
  page: LegalPage;
  onOpen: (page: LegalPage) => void;
  className: string;
}) {
  return (
    <a
      href={`/${page}`}
      className={className}
      onClick={(event) => {
        event.preventDefault();
        onOpen(page);
      }}
    >
      {LEGAL_DOCUMENTS[page].title}
    </a>
  );
}

export function LegalFooter({ onOpen }: { onOpen: (page: LegalPage) => void }) {
  const className = 'hover:text-snow focus-visible:text-snow focus-visible:underline focus-visible:outline-none';
  return (
    <p className="flex gap-2 text-caption text-snow/60">
      <LegalLink page="privacy" onOpen={onOpen} className={className} />
      <span aria-hidden>·</span>
      <LegalLink page="terms" onOpen={onOpen} className={className} />
    </p>
  );
}

export function LegalLinks({ onOpen }: { onOpen: (page: LegalPage) => void }) {
  const link = (page: LegalPage) => (
    <LegalLink
      page={page}
      onOpen={onOpen}
      className="text-snow/70 underline underline-offset-2 hover:text-snow focus-visible:outline-2 focus-visible:outline-frost-400"
    />
  );

  return (
    <p className="max-w-xs text-caption leading-relaxed text-snow/60">
      By continuing, you agree to our {link('terms')} and acknowledge our {link('privacy')}.
    </p>
  );
}
