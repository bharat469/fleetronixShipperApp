import React from 'react';
import renderer, { act } from 'react-test-renderer';
import QuoteRequestForm from '../QuoteRequestForm';
import { QuoteFormValues } from '../../../types/chat';

describe('QuoteRequestForm', () => {
  const initialValues: QuoteFormValues = {
    fleet_rent: '1000',
    toll: '20',
    driver: '0',
    taxes: '0',
    remark: '',
  };

  it('renders title "Your Quote" and all input fields correctly', () => {
    const onChangeField = jest.fn();
    const onClose = jest.fn();

    let tree: any;
    act(() => {
      tree = renderer.create(
        <QuoteRequestForm
          values={initialValues}
          onChangeField={onChangeField}
          onClose={onClose}
          total={1020}
        />
      );
    });

    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');

    expect(textContents).toContain('Your Quote');
    expect(textContents).toContain('Fleet Rent');
    expect(textContents).toContain('Toll(optional)');
    expect(textContents).toContain('Driver(optional)');
    expect(textContents).toContain('Taxes(optional)');
    expect(textContents).toContain('Remark(optional)');
    expect(textContents).toContain('1,020');
  });

  it('calls onChangeField when text is entered in TextInput fields', () => {
    const onChangeField = jest.fn();
    const onClose = jest.fn();

    let tree: any;
    act(() => {
      tree = renderer.create(
        <QuoteRequestForm
          values={initialValues}
          onChangeField={onChangeField}
          onClose={onClose}
          total={1020}
        />
      );
    });

    const fleetInput = tree.root.findByProps({ testID: 'quote-fleet-rent-input' });
    expect(fleetInput).toBeDefined();
    act(() => {
      fleetInput.props.onChangeText('1500');
    });
    expect(onChangeField).toHaveBeenCalledWith('fleet_rent', '1500');

    const remarkInput = tree.root.findByProps({ testID: 'quote-remark-input' });
    expect(remarkInput).toBeDefined();
    act(() => {
      remarkInput.props.onChangeText('Available tomorrow');
    });
    expect(onChangeField).toHaveBeenCalledWith('remark', 'Available tomorrow');
  });

  it('increments and decrements taxes via stepper buttons', () => {
    const onChangeField = jest.fn();
    const onClose = jest.fn();

    let tree: any;
    act(() => {
      tree = renderer.create(
        <QuoteRequestForm
          values={{ ...initialValues, taxes: '200' }}
          onChangeField={onChangeField}
          onClose={onClose}
          total={1220}
        />
      );
    });

    const upBtn = tree.root.findByProps({ testID: 'tax-stepper-up' });
    const downBtn = tree.root.findByProps({ testID: 'tax-stepper-down' });

    expect(upBtn).toBeDefined();
    expect(downBtn).toBeDefined();

    act(() => {
      upBtn.props.onPress();
    });
    expect(onChangeField).toHaveBeenCalledWith('taxes', '300');

    act(() => {
      downBtn.props.onPress();
    });
    expect(onChangeField).toHaveBeenCalledWith('taxes', '100');
  });

  it('calls onClose when close button (✕) is pressed', () => {
    const onChangeField = jest.fn();
    const onClose = jest.fn();

    let tree: any;
    act(() => {
      tree = renderer.create(
        <QuoteRequestForm
          values={initialValues}
          onChangeField={onChangeField}
          onClose={onClose}
          total={1020}
        />
      );
    });

    const closeBtn = tree.root.findByProps({ testID: 'quote-close-btn' });
    expect(closeBtn).toBeDefined();

    act(() => {
      closeBtn.props.onPress();
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
