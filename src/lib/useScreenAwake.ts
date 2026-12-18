import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect } from 'react';

/**
 * Mantém a tela acesa enquanto o componente estiver montado.
 * Diferente do useKeepAwake, ignora falhas (no navegador a trava pode não ter sido ativada ainda).
 */
export function useScreenAwake(tag: string) {
  useEffect(() => {
    let active = false;
    activateKeepAwakeAsync(tag)
      .then(() => {
        active = true;
      })
      .catch(() => {});
    return () => {
      if (active) deactivateKeepAwake(tag).catch(() => {});
    };
  }, [tag]);
}
