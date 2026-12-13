import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

export async function chooseSelectOption(
  user: ReturnType<typeof userEvent.setup>,
  label: string | RegExp,
  option: string | RegExp,
) {
  await user.click(screen.getByRole('combobox', { name: label }));
  await user.click(await screen.findByRole('option', { name: option }));
}
