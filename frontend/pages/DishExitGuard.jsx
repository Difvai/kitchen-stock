import React, { useId, useLayoutEffect, useRef, useState } from 'react';

function warnBeforeUnload(event) {
  event.preventDefault();
  event.returnValue = true;
}

export default function DishExitGuard({ guard, saving, isNew }) {
  const [pending, setPending] = useState(null);
  const dialog = useRef(null);
  const id = useId();

  useLayoutEffect(() => {
    guard.current = saving ? request => request?.stay?.() : setPending;
    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => {
      guard.current = null;
      window.removeEventListener('beforeunload', warnBeforeUnload);
    };
  }, [guard, saving]);

  useLayoutEffect(() => {
    if (!pending) return;
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, [pending]);

  if (!pending) return null;

  function stay() {
    setPending(null);
    pending.stay?.();
  }

  return (
    <dialog ref={dialog} className="recipe-exit" aria-labelledby={id} aria-describedby={id + '-hint'}
      onCancel={event => { event.preventDefault(); stay(); }}>
      <h2 id={id}>Несохранённые изменения</h2>
      <p id={id + '-hint'}>{isNew
        ? 'Если выйти сейчас, новое блюдо не появится в списке.'
        : 'Если выйти сейчас, изменения в рецепте потеряются.'}</p>
      <div>
        <button type="button" className="action-link" onClick={stay}>Остаться</button>
        <button type="button" className="dish-link" onClick={pending.leave}>Выйти без сохранения</button>
      </div>
    </dialog>
  );
}
