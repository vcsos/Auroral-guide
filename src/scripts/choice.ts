/** Store selection in this MPA history entry, preserving scroll and other filters. */
export function choiceGroup(selector: string, key: string, onChange: () => void) {
  const buttons = [...document.querySelectorAll<HTMLButtonElement>(selector)];
  const valueOf = (button: HTMLButtonElement) => button.dataset.value ?? button.dataset.tag ?? button.dataset.index!;
  let selected = buttons.find(button => valueOf(button) === history.state?.[key]) ?? buttons[0];

  function sync() {
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button === selected));
      if (button.closest('.filter')) button.classList.toggle('picked', button === selected);
    }
  }
  function select(button: HTMLButtonElement) {
    selected = button;
    sync();
    history.replaceState({ ...history.state, [key]: valueOf(button) }, '');
  }
  for (const button of buttons) {
    button.addEventListener('click', () => {
      select(button);
      onChange();
    });
  }
  sync();
  return {
    buttons,
    get value() { return valueOf(selected); },
    reset(focus = true) {
      select(buttons[0]);
      if (focus) selected.focus();
    },
  };
}
