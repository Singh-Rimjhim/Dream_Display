// Global Keyboard Shortcuts Controller
export function attachGlobalShortcuts({
  onSearch,
  onStartMenu,
  onMinimizeAll,
  onCloseFocused,
  onCycleWindow,
  onEscape
}) {
  const handler = (e) => {
    const key = e.key.toLowerCase();
    const inEditable = Boolean(
      e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable)
    );

    if ((e.ctrlKey || e.metaKey) && key === 'k') {
      e.preventDefault();
      onSearch?.();
      return;
    }

    if ((e.altKey && e.code === 'Space') || (e.ctrlKey && e.key === 'Escape')) {
      e.preventDefault();
      onStartMenu?.();
      return;
    }

    if (e.altKey && key === 'd') {
      e.preventDefault();
      onMinimizeAll?.();
      return;
    }

    if (e.altKey && key === 'w') {
      e.preventDefault();
      onCloseFocused?.();
      return;
    }

    if (e.altKey && e.key === 'Tab') {
      e.preventDefault();
      onCycleWindow?.();
      return;
    }

    if (e.key === 'Escape' && !inEditable) {
      onEscape?.();
    } else if (e.key === 'Escape' && e.target?.id && ['global-search-input', 'start-search-input'].includes(e.target.id)) {
      e.preventDefault();
      onEscape?.();
    }
  };

  window.addEventListener('keydown', handler);
  return () => window.removeEventListener('keydown', handler);
}
