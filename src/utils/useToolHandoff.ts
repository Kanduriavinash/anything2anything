import { useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import type { HandoffFileRecord } from '../types/tool';
import { consumeHandoffFile, handoffRecordToFile } from './fileHandoff';

export function useTextHandoff(onText: (text: string, file: File) => void) {
  const { setActiveHandoffPreview } = useApp();
  const cbRef = useRef(onText);

  useEffect(() => {
    cbRef.current = onText;
  }, [onText]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const rec: HandoffFileRecord | null = await consumeHandoffFile();
      if (!rec || !active) return;
      setActiveHandoffPreview(null);
      const file = handoffRecordToFile(rec);
      const text = await file.text();
      if (active) cbRef.current(text, file);
    })();
    return () => {
      active = false;
    };
  }, [setActiveHandoffPreview]);
}
