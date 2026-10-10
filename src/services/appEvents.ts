import { useEffect, useRef } from 'react';

export type AppEventName = 'focusNote';

type AppEventHandler = (data?: unknown) => void;

const listeners = new Map<AppEventName, Set<AppEventHandler>>();

export function emitEvent(name: AppEventName, data?: unknown) {
  listeners.get(name)?.forEach((handler) => handler(data));
}

export function useEvent(name: AppEventName, handler: AppEventHandler) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    const listener: AppEventHandler = (data) => handlerRef.current(data);
    let handlers = listeners.get(name);

    if (!handlers) {
      handlers = new Set();
      listeners.set(name, handlers);
    }

    handlers.add(listener);

    return () => {
      handlers.delete(listener);
    };
  }, [name]);
}
