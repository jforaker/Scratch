import { useCallback, useState } from 'react';

export function useScratchMenus() {
  const [isSettingsMenuOpen, setIsSettingsMenuOpen] = useState(false);
  const [isNoteMenuOpen, setIsNoteMenuOpen] = useState(false);

  const closeMenus = useCallback(() => {
    setIsNoteMenuOpen(false);
    setIsSettingsMenuOpen(false);
  }, []);

  const toggleNoteMenu = useCallback(() => {
    setIsNoteMenuOpen((prev) => !prev);
    setIsSettingsMenuOpen(false);
  }, []);

  const toggleSettingsMenu = useCallback(() => {
    setIsSettingsMenuOpen((prev) => !prev);
    setIsNoteMenuOpen(false);
  }, []);

  const openSettingsMenu = useCallback(() => {
    setIsSettingsMenuOpen(true);
    setIsNoteMenuOpen(false);
  }, []);

  return {
    isNoteMenuOpen,
    isSettingsMenuOpen,
    closeMenus,
    openSettingsMenu,
    toggleNoteMenu,
    toggleSettingsMenu,
  };
}
