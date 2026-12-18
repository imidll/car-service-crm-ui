import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '@/components/ui/button';

describe('Button', () => {
  it('renders label and handles click events', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    render(
      <Button variant="accent" onClick={handleClick}>
        Create Order
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Create Order' });
    await user.click(button);

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('prevents clicks when disabled', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    render(
      <Button disabled onClick={handleClick}>
        Disabled Action
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Disabled Action' });
    await user.click(button);

    expect(handleClick).not.toHaveBeenCalled();
  });
});
