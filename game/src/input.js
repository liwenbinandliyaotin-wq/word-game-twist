// Keyboard and mouse input: typing goes to the word box, Enter submits, Space starts,
// P pauses, and the on-screen buttons do the same for mouse players.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput({ onSubmit, onConfirm, onPause }) {
  let actions = 0;
  const input = document.getElementById('word-input');

  function submit() {
    const word = input.value;
    input.value = '';
    onSubmit(word);
  }

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      submit();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.target === input) return;
    if (event.code === 'Space' || event.key === 'Enter') {
      event.preventDefault();
      actions |= ACTION_CONFIRM;
    } else if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') {
      actions |= ACTION_PAUSE;
    }
  });

  document.getElementById('start-button').addEventListener('click', () => onConfirm());
  document.getElementById('again-button').addEventListener('click', () => onConfirm());
  document.getElementById('submit-button').addEventListener('click', submit);
  document.getElementById('pause-button').addEventListener('click', () => onPause());

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
