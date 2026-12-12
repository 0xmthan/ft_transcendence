import Modal from '../ui/Modal.tsx';
import todo from '../ui/assets/todo.png';
import type { LegalPage } from './useLegalPage.ts';

const TITLES: Record<LegalPage, string> = {
  privacy: 'Privacy Policy',
  terms: 'Terms of Service',
};

export default function LegalModal({ page, onClose }: { page: LegalPage; onClose: () => void }) {
  return (
    <Modal title={TITLES[page]} onClose={onClose}>
      <img src={todo} alt="" className="w-full rounded" />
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
      {TITLES[page]}
    </a>
  );
}

export function LegalFooter({ onOpen }: { onOpen: (page: LegalPage) => void }) {
  const className = 'hover:text-white focus-visible:text-white focus-visible:outline-none';
  return (
    <p className="flex gap-2 text-xs text-white/40">
      <LegalLink page="privacy" onOpen={onOpen} className={className} />
      <span aria-hidden>·</span>
      <LegalLink page="terms" onOpen={onOpen} className={className} />
    </p>
  );
}

export function LegalLinks({ onOpen }: { onOpen: (page: LegalPage) => void }) {
  const link = (page: LegalPage) => (
    <LegalLink page={page} onOpen={onOpen} className="text-white/70 underline underline-offset-2 hover:text-white" />
  );

  return (
    <p className="max-w-xs text-xs leading-relaxed text-white/40">
      By continuing, you agree to our {link('terms')} and acknowledge our {link('privacy')}.
    </p>
  );
}
