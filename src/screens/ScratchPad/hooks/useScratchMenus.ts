import { useCallback, useState } from 'react';

export function useScratchMenus() {
  const [isNoteMenuOpen, setIsNoteMenuOpen] = useState(false);

  const closeMenus = useCallback(() => {
    setIsNoteMenuOpen(false);
  }, []);

  const toggleNoteMenu = useCallback(() => {
    setIsNoteMenuOpen((prev) => !prev);
  }, []);

  return {
    isNoteMenuOpen,
    closeMenus,
    toggleNoteMenu,
  };
}
