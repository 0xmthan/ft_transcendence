import { Link } from 'react-router';
import { formatDate, getLanguage, splitMessage, t } from '../i18n/index.ts';
import Modal from '../ui/Modal.tsx';
import { LEGAL_DOCUMENTS, LEGAL_UPDATED, type LegalPage } from './legalContent.ts';

function LegalLink({ page, className }: { page: LegalPage; className: string }) {
  return (
    <Link to={`/${page}`} state={{ fromApp: true }} className={className}>
      {t(`legal.${page}`)}
    </Link>
  );
}

export function LegalFooter() {
  const className = 'hover:text-snow focus-visible:text-snow focus-visible:underline focus-visible:outline-none';
  return (
    <p className="flex gap-2 text-caption text-snow/60">
      <LegalLink page="privacy" className={className} />
      <span aria-hidden>·</span>
      <LegalLink page="terms" className={className} />
    </p>
  );
}

export function LegalLinks() {
  const className =
    'text-snow/70 underline underline-offset-2 hover:text-snow focus-visible:outline-2 focus-visible:outline-frost-400';

  return (
    <p className="max-w-xs text-caption leading-relaxed text-snow/60">
      {splitMessage('auth.consent').map((part) =>
        part === 'terms' || part === 'privacy' ? <LegalLink key={part} page={part} className={className} /> : part,
      )}
    </p>
  );
}

export default function LegalModal({ page, onClose }: { page: LegalPage; onClose: () => void }) {
  const doc = LEGAL_DOCUMENTS[getLanguage()][page];
  return (
    <Modal title={t(`legal.${page}`)} onClose={onClose}>
      <div className="space-y-6 text-body leading-relaxed text-snow/75 select-text">
        <div className="space-y-2 border-b border-snow/10 pb-4">
          <p className="text-caption tracking-wider text-snow/60 uppercase">
            {t('legal.updated', { date: formatDate(LEGAL_UPDATED[page]) })}
          </p>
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
