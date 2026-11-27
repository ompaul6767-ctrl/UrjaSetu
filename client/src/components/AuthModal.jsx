import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';

export default function AuthModal({ open, onClose, initialMode }) {
  const dialogRef = useRef(null);
  const emailInputRef = useRef(null);
  const nameInputRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const prefersReducedMotion = useReducedMotion();
  const navigate = useNavigate();
  const [mode, setMode] = useState(initialMode || 'login');

  onCloseRef.current = onClose;

  useEffect(() => {
    if (open) setMode(initialMode || 'login');
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return undefined;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onCloseRef.current();
        return;
      }

      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusableElements = dialogRef.current.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];

      if (!first || !last) {
        event.preventDefault();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (mode === 'register') {
      nameInputRef.current?.focus();
    } else {
      emailInputRef.current?.focus();
    }
  }, [open, mode]);

  const handleSuccess = () => {
    onClose();
    navigate('/dashboard', { replace: true });
  };

  const headingId = mode === 'register' ? 'register-heading' : 'login-heading';

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.25, ease: 'easeOut' }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={headingId}
            tabIndex={-1}
            className="relative my-auto max-h-[90vh] w-[92vw] max-w-md overflow-y-auto rounded-3xl border border-white/20 bg-white/10 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-8"
            initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.95, y: prefersReducedMotion ? 0 : 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.95, y: prefersReducedMotion ? 0 : 20 }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.25,
              ease: 'easeOut',
            }}
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/10 to-transparent" />
            <div className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-emerald-400/15 blur-3xl" />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close authentication dialog"
              className="absolute right-4 top-4 z-10 rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="relative">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={mode}
                  onAnimationComplete={() => {
                    if (mode === 'register') {
                      nameInputRef.current?.focus();
                    } else {
                      emailInputRef.current?.focus();
                    }
                  }}
                  initial={prefersReducedMotion ? false : { opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 1, x: 0 }
                      : { opacity: 0, x: -12 }
                  }
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.2,
                    ease: 'easeOut',
                  }}
                >
                  {mode === 'register' ? (
                    <RegisterForm
                      onSuccess={handleSuccess}
                      onSwitchMode={setMode}
                      nameInputRef={nameInputRef}
                      titleId={headingId}
                      glass
                    />
                  ) : (
                    <LoginForm
                      onSuccess={handleSuccess}
                      onSwitchMode={setMode}
                      emailInputRef={emailInputRef}
                      titleId={headingId}
                      glass
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
