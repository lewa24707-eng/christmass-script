import { motion, AnimatePresence } from 'framer-motion';

interface SceneLoadingProps {
  visible: boolean;
}

export function SceneLoading({ visible }: SceneLoadingProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#06101C] px-6 text-center"
          aria-live="polite"
        >
          <p className="text-xs font-medium tracking-[0.26em] text-[#E8C77B] uppercase">
            Christmas 2026
          </p>
          <h1 className="font-display mt-3 text-4xl font-medium text-[#FFF8E9] sm:text-5xl">
            A Christmas Wish
          </h1>
          <div className="mt-8 h-px w-40 overflow-hidden bg-[#E8C77B]/20">
            <motion.div
              className="h-full w-1/2 bg-gradient-to-r from-transparent via-[#E8C77B] to-transparent"
              initial={{ x: '-100%' }}
              animate={{ x: '200%' }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            />
          </div>
          <p className="mt-4 text-xs tracking-[0.14em] text-[#FFF8E9]/55 uppercase">
            Preparing the winter world
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
