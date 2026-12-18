import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { ClientWorkspaceModal } from '@/features/clients/client-modal';
import { getVisitHeading } from '@/features/clients/schema';
import { useUiStore } from '@/stores/ui-store';

describe('ClientWorkspaceModal', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useUiStore.setState({
      modalOpen: true,
      modalView: 'create',
      activeClientId: null,
      searchQuery: '',
      onlyWithCar: false,
      sortBy: null,
      sortDir: null,
    });
  });

  it('extracts first sentence as visit heading from unified visit text', () => {
    expect(
      getVisitHeading({
        title: undefined,
        details: 'Первое предложение заметки. Второе предложение с подробностями.',
      }),
    ).toBe('Первое предложение заметки.');

    expect(
      getVisitHeading({
        title: 'Плановое ТО',
        details: 'Замена масла и фильтров.',
      }),
    ).toBe('Плановое ТО.');
  });

  it('supports snapshot rollback, identical single-block visit create/edit form, deleting remark, and top card pager', async () => {
    const user = userEvent.setup();
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={client}>
        <ClientWorkspaceModal />
      </QueryClientProvider>,
    );

    const nameInput = screen.getByLabelText('Имя');
    await user.click(nameInput);
    await user.type(nameInput, 'Волков');

    const matchesList = await screen.findByLabelText('Совпадения по имени');
    expect(matchesList).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Алексей Волков/ }));

    expect(useUiStore.getState().modalView).toBe('view');
    expect(
      screen.getByRole('button', { name: 'Скопировать номер +7 (916) 482-19-30' }),
    ).toBeInTheDocument();

    // Version 1 snapshot is automatically saved on load; rollback starts disabled until a change is made
    const rollbackBtn = await screen.findByRole('button', { name: 'Откатить' });
    expect(rollbackBtn).toBeDisabled();

    // Explicit sections for each vehicle are shown with their own remarks
    const bmwSection = await screen.findByRole('region', { name: 'Замечания для BMW X5' });
    const porscheSection = screen.getByRole('region', {
      name: 'Замечания для Porsche Cayenne',
    });

    // First remark for BMW X5 is automatically expanded while subsequent BMW X5 remark stays collapsed
    const firstVisitBtn = within(bmwSection).getByRole('button', { name: /Плановое ТО/ });
    expect(firstVisitBtn).toHaveAttribute('aria-expanded', 'true');
    expect(within(bmwSection).getByText(/Замена синтетического масла 5W-30/)).toBeInTheDocument();
    expect(within(bmwSection).getByRole('button', { name: /Шиномонтаж/ })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(
      within(bmwSection).queryByRole('button', { name: /Замена передних тормозных колодок/ }),
    ).not.toBeInTheDocument();
    expect(
      within(porscheSection).getByRole('button', { name: /Замена передних тормозных колодок/ }),
    ).toHaveAttribute('aria-expanded', 'true');

    // Edit expanded BMW remark, test collapse-cancel arrow, then edit and save
    await user.click(within(bmwSection).getByRole('button', { name: 'Редактировать замечание' }));
    const editDetails = within(bmwSection).getByLabelText('Описание замечания');
    await user.type(editDetails, ' (черновик)');
    await user.click(
      within(bmwSection).getByRole('button', { name: 'Свернуть и отменить редактирование' }),
    );
    const collapsedFirstVisit = await within(bmwSection).findByRole('button', {
      name: /Плановое ТО/,
    });
    expect(collapsedFirstVisit).toHaveAttribute('aria-expanded', 'false');

    // Click anywhere on collapsed row to reopen, then edit and save
    await user.click(collapsedFirstVisit);
    await user.click(
      await within(bmwSection).findByRole('button', { name: 'Редактировать замечание' }),
    );
    const editInput = within(bmwSection).getByLabelText('Описание замечания');
    await user.clear(editInput);
    await user.type(editInput, 'ТО и диагностика. Замена тормозных колодок.');
    await user.click(within(bmwSection).getByRole('button', { name: 'Сохранить замечание' }));
    expect(
      await within(bmwSection).findByRole('button', { name: /ТО и диагностика/ }),
    ).toBeInTheDocument();

    // Verify license plate copy button is also available on the card
    expect(
      screen.getByRole('button', { name: /Скопировать госномер 7 · 777-199/ }),
    ).toBeInTheDocument();

    // Delete expanded BMW remark via two-step inline confirmation (Trash -> Undo/X)
    await user.click(await within(bmwSection).findByRole('button', { name: 'Удалить замечание' }));
    expect(
      within(bmwSection).getByRole('button', { name: 'Отменить удаление замечания' }),
    ).toBeInTheDocument();
    await user.click(
      within(bmwSection).getByRole('button', { name: 'Подтвердить удаление замечания' }),
    );
    await waitFor(() => {
      expect(
        within(bmwSection).queryByRole('button', { name: /ТО и диагностика/ }),
      ).not.toBeInTheDocument();
    });

    // Roll back to initial v1 snapshot using top header button
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Откатить' })).toBeEnabled();
    });
    await user.click(screen.getByRole('button', { name: 'Откатить' }));
    expect(await screen.findByRole('button', { name: /Плановое ТО/ })).toBeInTheDocument();

    // Navigate to next client via top RecordPager without stale alerts
    await user.click(screen.getByRole('button', { name: 'Следующая клиент' }));
    expect(
      await screen.findByRole('heading', {
        name: /Константинопольский-Александровский/,
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('adds a visit cleanly and creates new client with multiple phones and cars', async () => {
    const user = userEvent.setup();
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    useUiStore.setState({
      modalOpen: true,
      modalView: 'view',
      activeClientId: 'cli-1',
    });

    render(
      <QueryClientProvider client={client}>
        <ClientWorkspaceModal />
      </QueryClientProvider>,
    );

    const bmwSection = await screen.findByRole('region', { name: 'Замечания для BMW X5' });
    await user.click(within(bmwSection).getByRole('button', { name: 'Новый визит для BMW X5' }));
    const detailsInput = within(bmwSection).getByLabelText('Описание замечания');
    await user.type(detailsInput, 'Проверка тормозов.{enter}Доливка жидкости.');
    expect(detailsInput).not.toHaveValue('Проверка тормозов.\nДоливка жидкости.');

    await user.click(within(bmwSection).getByRole('button', { name: 'Сохранить замечание' }));
    expect(
      await within(bmwSection).findByRole('button', { name: /Проверка тормозов/ }),
    ).toBeInTheDocument();

    // Switch to create mode and create a client with two phones and two cars
    useUiStore.setState({ modalOpen: true, modalView: 'create', activeClientId: null });

    await user.type(await screen.findByLabelText('Номер телефона'), '9991112233');
    await user.click(screen.getByRole('button', { name: 'Ещё номер' }));
    const phoneInputs = screen.getAllByLabelText('Номер телефона');
    expect(phoneInputs).toHaveLength(2);
    await user.type(phoneInputs[1] as HTMLElement, '9262223344');

    // Mark second phone as primary
    await user.click(screen.getByRole('button', { name: 'Сделать основным' }));

    await user.type(screen.getByLabelText('Имя'), 'Кирилл Смирнов');

    await user.click(screen.getByText('Автомобиль и госномер'));
    const carInput = screen.getByLabelText('Марка и модель');
    await user.click(carInput);

    const carDropdown = await screen.findByLabelText('Марки и совпадения авто');
    expect(carDropdown).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'BMW' }));
    expect(carInput).toHaveValue('BMW ');

    await user.type(screen.getByLabelText('Цифры госномера'), '555199');

    // Add a second vehicle (no primary selector on vehicles)
    await user.click(screen.getByRole('button', { name: 'Ещё авто' }));
    const carInputs = screen.getAllByLabelText('Марка и модель');
    expect(carInputs).toHaveLength(2);
    await user.type(carInputs[1] as HTMLElement, 'Audi Q7');

    const plateInputs = screen.getAllByLabelText('Цифры госномера');
    await user.type(plateInputs[1] as HTMLElement, '888199');

    await user.click(screen.getByRole('button', { name: 'Добавить' }));

    await waitFor(() => {
      expect(useUiStore.getState().modalOpen).toBe(false);
    });
  });

  it('switches primary phone directly from multi-phone client card', async () => {
    const user = userEvent.setup();
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    useUiStore.setState({
      modalOpen: true,
      modalView: 'view',
      activeClientId: 'cli-1',
    });

    render(
      <QueryClientProvider client={client}>
        <ClientWorkspaceModal />
      </QueryClientProvider>,
    );

    expect(
      await screen.findByRole('button', { name: 'Скопировать номер +7 (903) 512-44-00' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Скопировать госномер 7 · 555-777' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Сделать основным' }));

    await waitFor(() => {
      const savedRaw = window.localStorage.getItem('car-service-crm-ui:clients:v4');
      expect(savedRaw).toBeTruthy();
      const saved = JSON.parse(savedRaw as string) as Array<{ id: string; phoneDigits?: string }>;
      expect(saved.find((item) => item.id === 'cli-1')?.phoneDigits).toBe('9035124400');
    });
  });

  it('displays separate remark groups per vehicle and attaches new visits to the targeted vehicle', async () => {
    const user = userEvent.setup();
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    useUiStore.setState({
      modalOpen: true,
      modalView: 'view',
      activeClientId: 'cli-1',
    });

    render(
      <QueryClientProvider client={client}>
        <ClientWorkspaceModal />
      </QueryClientProvider>,
    );

    const bmwSection = await screen.findByRole('region', { name: 'Замечания для BMW X5' });
    const porscheSection = screen.getByRole('region', {
      name: 'Замечания для Porsche Cayenne',
    });

    expect(within(bmwSection).getByRole('button', { name: /Плановое ТО/ })).toBeInTheDocument();
    expect(
      within(porscheSection).getByRole('button', {
        name: /Замена передних тормозных колодок/,
      }),
    ).toHaveAttribute('aria-expanded', 'true');

    // Add a new visit specifically inside Porsche Cayenne section
    await user.click(
      within(porscheSection).getByRole('button', { name: 'Новый визит для Porsche Cayenne' }),
    );
    await user.type(
      within(porscheSection).getByLabelText('Описание замечания'),
      'Полировка фар и бронеплёнка.',
    );
    await user.click(within(porscheSection).getByRole('button', { name: 'Сохранить замечание' }));

    expect(
      await within(porscheSection).findByRole('button', { name: /Полировка фар и бронеплёнка/ }),
    ).toBeInTheDocument();
    expect(
      within(bmwSection).queryByRole('button', { name: /Полировка фар и бронеплёнка/ }),
    ).not.toBeInTheDocument();
  });
});
