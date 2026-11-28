'use client';
import { motion, useReducedMotion } from 'motion/react';

/** Route transition: a short rise + fade, with a red wipe on the top edge. */
export default function Template({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <>
      {!reduce && (
        <motion.div
          aria-hidden
          className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-red"
          initial={{ scaleX: 0, opacity: 1 }}
          animate={{ scaleX: 1, opacity: 0 }}
          transition={{ scaleX: { duration: 0.5, ease: [0.22, 1, 0.36, 1] }, opacity: { delay: 0.45, duration: 0.3 } }}
        />
      )}
      <motion.div
        // opacity only: a transform here would break position:fixed/sticky descendants
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </>
  );
}
