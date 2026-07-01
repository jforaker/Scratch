import { useState } from 'react';

export function useScratchMenus() {
  const [isSettingsMenuOpen, setIsSettingsMenuOpen] = useState(false);
  const [isNoteMenuOpen, setIsNoteMenuOpen] = useState(false);

  const closeMenus = () => {
    setIsNoteMenuOpen(false);
    setIsSettingsMenuOpen(false);
  };

  const toggleNoteMenu = () => {
    setIsNoteMenuOpen((prev) => !prev);
    setIsSettingsMenuOpen(false);
  };

  const toggleSettingsMenu = () => {
    setIsSettingsMenuOpen((prev) => !prev);
    setIsNoteMenuOpen(false);
  };

  return {
    isNoteMenuOpen,
    isSettingsMenuOpen,
    closeMenus,
    toggleNoteMenu,
    toggleSettingsMenu,
  };
}
